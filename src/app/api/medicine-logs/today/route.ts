import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reconcileForPatient } from "@/lib/reminder-engine";

/**
 * GET /api/medicine-logs/today
 *
 * Returns today's MedicineLog entries for the authenticated patient.
 * Runs on-demand reconciliation as a safety net before fetching.
 */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // On-demand reconciliation — ensures logs exist even if cron hasn't run
    await reconcileForPatient(session.user.id);

    // Get the user's timezone
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { timezone: true },
    });

    const timezone = user?.timezone || "Asia/Kolkata";

    // Calculate today's boundaries in the user's timezone
    const now = new Date();
    const userNow = new Date(
      now.toLocaleString("en-US", { timeZone: timezone })
    );
    const todayStart = new Date(userNow);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(userNow);
    todayEnd.setHours(23, 59, 59, 999);

    // Convert back to UTC for querying
    const utcOffset = now.getTime() - userNow.getTime();
    const utcTodayStart = new Date(todayStart.getTime() + utcOffset);
    const utcTodayEnd = new Date(todayEnd.getTime() + utcOffset);

    const logs = await prisma.medicineLog.findMany({
      where: {
        medicine: {
          userId: session.user.id,
        },
        scheduledTime: {
          gte: utcTodayStart,
          lte: utcTodayEnd,
        },
      },
      include: {
        medicine: {
          select: {
            id: true,
            name: true,
            type: true,
            dosage: true,
            instructions: true,
            image: true,
          },
        },
      },
      orderBy: { scheduledTime: "asc" },
    });

    return NextResponse.json({ success: true, data: logs });
  } catch (error) {
    console.error("GET /api/medicine-logs/today error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch today's logs" },
      { status: 500 }
    );
  }
}
