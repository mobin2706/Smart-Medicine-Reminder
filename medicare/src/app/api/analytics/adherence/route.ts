import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/get-authenticated-user";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/analytics/adherence
 *
 * Returns structured adherence analytics for the authenticated patient.
 *
 * Query params:
 *   range: "7d" | "30d" | "90d" | "this_week" | "this_month" | "custom"
 *   startDate: ISO date string (required for "custom")
 *   endDate: ISO date string (required for "custom")
 *   medicineId: optional filter for single medicine
 *
 * Response includes:
 *   - summary (taken, missed, skipped, completionRate)
 *   - daily adherence breakdown
 *   - per-medicine stats
 *   - streaks (current, longest)
 *   - calendar heatmap data
 */
export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Get user timezone
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { timezone: true, role: true },
    });

    if (!dbUser || dbUser.role !== "PATIENT") {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    const timezone = dbUser.timezone || "Asia/Kolkata";
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "7d";
    const medicineIdFilter = searchParams.get("medicineId") || undefined;

    // ─── Calculate date boundaries ───
    const now = new Date();
    const userNow = new Date(
      now.toLocaleString("en-US", { timeZone: timezone })
    );

    let rangeStart: Date;
    let rangeEnd: Date = new Date(userNow);
    rangeEnd.setHours(23, 59, 59, 999);

    switch (range) {
      case "7d":
        rangeStart = new Date(userNow);
        rangeStart.setDate(rangeStart.getDate() - 6);
        rangeStart.setHours(0, 0, 0, 0);
        break;
      case "30d":
        rangeStart = new Date(userNow);
        rangeStart.setDate(rangeStart.getDate() - 29);
        rangeStart.setHours(0, 0, 0, 0);
        break;
      case "90d":
        rangeStart = new Date(userNow);
        rangeStart.setDate(rangeStart.getDate() - 89);
        rangeStart.setHours(0, 0, 0, 0);
        break;
      case "this_week": {
        rangeStart = new Date(userNow);
        const dayOfWeek = rangeStart.getDay();
        rangeStart.setDate(rangeStart.getDate() - dayOfWeek);
        rangeStart.setHours(0, 0, 0, 0);
        break;
      }
      case "this_month":
        rangeStart = new Date(userNow.getFullYear(), userNow.getMonth(), 1);
        rangeStart.setHours(0, 0, 0, 0);
        break;
      case "custom": {
        const customStart = searchParams.get("startDate");
        const customEnd = searchParams.get("endDate");
        if (!customStart || !customEnd) {
          return NextResponse.json(
            { success: false, error: "startDate and endDate required for custom range" },
            { status: 400 }
          );
        }
        rangeStart = new Date(customStart);
        rangeStart.setHours(0, 0, 0, 0);
        rangeEnd = new Date(customEnd);
        rangeEnd.setHours(23, 59, 59, 999);
        // Clamp future end dates
        const todayEnd = new Date(userNow);
        todayEnd.setHours(23, 59, 59, 999);
        if (rangeEnd > todayEnd) {
          rangeEnd = todayEnd;
        }
        break;
      }
      default:
        rangeStart = new Date(userNow);
        rangeStart.setDate(rangeStart.getDate() - 6);
        rangeStart.setHours(0, 0, 0, 0);
    }

    // Convert local range to UTC for database queries
    const utcOffset = now.getTime() - userNow.getTime();
    const utcRangeStart = new Date(rangeStart.getTime() + utcOffset);
    const utcRangeEnd = new Date(rangeEnd.getTime() + utcOffset);
    const utcNow = now;

    // ─── Fetch logs in range ───
    const whereClause: Record<string, unknown> = {
      medicine: {
        userId: user.id,
        ...(medicineIdFilter ? { id: medicineIdFilter } : {}),
      },
      scheduledTime: {
        gte: utcRangeStart,
        lte: utcRangeEnd,
      },
    };

    const logs = await prisma.medicineLog.findMany({
      where: whereClause,
      include: {
        medicine: {
          select: {
            id: true,
            name: true,
            type: true,
            dosage: true,
          },
        },
      },
      orderBy: { scheduledTime: "asc" },
    });

    // ─── Filter out future doses from calculations ───
    const pastLogs = logs.filter(
      (l) => new Date(l.scheduledTime) <= utcNow
    );

    // ─── Summary ───
    const taken = pastLogs.filter((l) => l.status === "TAKEN").length;
    const missed = pastLogs.filter((l) => l.status === "MISSED").length;
    const skipped = pastLogs.filter((l) => l.status === "SKIPPED").length;
    const pending = pastLogs.filter(
      (l) => l.status === "PENDING" || l.status === "SNOOZED"
    ).length;
    const finalized = taken + missed;
    const completionRate =
      finalized > 0 ? Math.round((taken / finalized) * 100) : null;

    // ─── Daily breakdown ───
    const dailyMap = new Map<
      string,
      { date: string; taken: number; missed: number; skipped: number; pending: number; total: number }
    >();

    // Initialize all days in range
    const cursor = new Date(rangeStart);
    while (cursor <= rangeEnd) {
      const key = formatLocalDate(cursor);
      dailyMap.set(key, {
        date: key,
        taken: 0,
        missed: 0,
        skipped: 0,
        pending: 0,
        total: 0,
      });
      cursor.setDate(cursor.getDate() + 1);
    }

    // Fill from logs
    for (const log of logs) {
      const logLocalDate = new Date(
        new Date(log.scheduledTime).toLocaleString("en-US", {
          timeZone: timezone,
        })
      );
      const key = formatLocalDate(logLocalDate);
      const day = dailyMap.get(key);
      if (!day) continue;

      day.total++;
      const isFuture = new Date(log.scheduledTime) > utcNow;
      if (isFuture) continue; // Don't count future doses

      switch (log.status) {
        case "TAKEN":
          day.taken++;
          break;
        case "MISSED":
          day.missed++;
          break;
        case "SKIPPED":
          day.skipped++;
          break;
        case "PENDING":
        case "SNOOZED":
          day.pending++;
          break;
      }
    }

    const dailyAdherence = Array.from(dailyMap.values()).map((day) => {
      const dayFinalized = day.taken + day.missed;
      return {
        ...day,
        completionRate:
          dayFinalized > 0
            ? Math.round((day.taken / dayFinalized) * 100)
            : null,
      };
    });

    // ─── Per-medicine stats ───
    const medicineMap = new Map<
      string,
      {
        id: string;
        name: string;
        type: string;
        dosage: string;
        taken: number;
        missed: number;
        skipped: number;
        total: number;
      }
    >();

    for (const log of pastLogs) {
      const med = log.medicine;
      if (!medicineMap.has(med.id)) {
        medicineMap.set(med.id, {
          id: med.id,
          name: med.name,
          type: med.type,
          dosage: med.dosage,
          taken: 0,
          missed: 0,
          skipped: 0,
          total: 0,
        });
      }
      const stats = medicineMap.get(med.id)!;
      stats.total++;
      if (log.status === "TAKEN") stats.taken++;
      if (log.status === "MISSED") stats.missed++;
      if (log.status === "SKIPPED") stats.skipped++;
    }

    const perMedicine = Array.from(medicineMap.values())
      .map((m) => {
        const f = m.taken + m.missed;
        return {
          ...m,
          completionRate: f > 0 ? Math.round((m.taken / f) * 100) : null,
        };
      })
      .sort((a, b) => (a.completionRate ?? 100) - (b.completionRate ?? 100));

    // Most missed medicine
    const mostMissed =
      perMedicine.length > 0
        ? perMedicine.reduce((max, m) => (m.missed > max.missed ? m : max))
        : null;

    // ─── Streak calculation ───
    /**
     * STREAK ALGORITHM:
     * A streak day qualifies if:
     *   1. The day has at least one TAKEN dose
     *   2. The day has zero MISSED doses
     *   3. SKIPPED-only days do NOT qualify
     *   4. Days with only PENDING/SNOOZED future doses don't break the streak
     *   5. Future dates are excluded
     *
     * Current streak: consecutive qualifying days ending today (or yesterday if today incomplete)
     * Longest streak: maximum consecutive qualifying days in range
     */
    const todayKey = formatLocalDate(userNow);
    const streakDays = dailyAdherence
      .filter((d) => d.date <= todayKey)
      .map((d) => {
        // A day qualifies if: taken > 0 AND missed === 0
        // A day with no finalized doses (only pending/snoozed or no doses) is neutral
        const hasFinalized = d.taken + d.missed > 0;
        const qualifies = hasFinalized && d.taken > 0 && d.missed === 0;
        const neutral = !hasFinalized; // no finalized doses yet
        return { date: d.date, qualifies, neutral };
      });

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    // Calculate longest streak
    for (const day of streakDays) {
      if (day.qualifies) {
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else if (day.neutral) {
        // Neutral days don't break streaks but don't extend them
      } else {
        tempStreak = 0;
      }
    }

    // Calculate current streak (from end backwards)
    for (let i = streakDays.length - 1; i >= 0; i--) {
      const day = streakDays[i];
      if (day.qualifies) {
        currentStreak++;
      } else if (day.neutral) {
        // Don't break, don't extend
      } else {
        break;
      }
    }

    // ─── Calendar heatmap data ───
    const calendarData = dailyAdherence.map((day) => {
      let level: 0 | 1 | 2 | 3 | 4;
      if (day.total === 0) {
        level = 0; // no scheduled doses
      } else if (day.completionRate === null) {
        level = 0; // no finalized data
      } else if (day.completionRate >= 100) {
        level = 4; // full completion
      } else if (day.completionRate >= 75) {
        level = 3; // high
      } else if (day.completionRate >= 50) {
        level = 2; // medium
      } else {
        level = 1; // low
      }

      return {
        date: day.date,
        level,
        taken: day.taken,
        missed: day.missed,
        skipped: day.skipped,
        total: day.total,
        completionRate: day.completionRate,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        range: {
          type: range,
          startDate: formatLocalDate(rangeStart),
          endDate: formatLocalDate(rangeEnd),
          label: `${formatDisplayDate(rangeStart)} – ${formatDisplayDate(rangeEnd)}`,
        },
        summary: {
          taken,
          missed,
          skipped,
          pending,
          completionRate,
          totalFinalized: finalized,
        },
        daily: dailyAdherence,
        perMedicine,
        mostMissed:
          mostMissed && mostMissed.missed > 0
            ? {
                id: mostMissed.id,
                name: mostMissed.name,
                type: mostMissed.type,
                dosage: mostMissed.dosage,
                missedCount: mostMissed.missed,
              }
            : null,
        streaks: {
          current: currentStreak,
          longest: longestStreak,
        },
        calendar: calendarData,
      },
    });
  } catch (error) {
    console.error("GET /api/analytics/adherence error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}

// ─── Helpers ───

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
