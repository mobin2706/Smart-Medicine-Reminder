import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/caregiver/patients
 *
 * List caregiver's ACTIVE patient connections with today's adherence summary.
 */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "CAREGIVER") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const connections = await prisma.caregiverConnection.findMany({
      where: {
        caregiverId: session.user.id,
        status: "ACTIVE",
      },
      include: {
        patient: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            timezone: true,
          },
        },
      },
      orderBy: { connectedAt: "desc" },
    });

    // For each patient, get today's adherence summary
    const now = new Date();
    const patients = await Promise.all(
      connections.map(async (conn) => {
        const tz = conn.patient.timezone || "Asia/Kolkata";
        const userNow = new Date(now.toLocaleString("en-US", { timeZone: tz }));
        const todayStart = new Date(userNow);
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date(userNow);
        todayEnd.setHours(23, 59, 59, 999);

        // Convert to UTC
        const utcOffset = now.getTime() - userNow.getTime();
        const utcStart = new Date(todayStart.getTime() + utcOffset);
        const utcEnd = new Date(todayEnd.getTime() + utcOffset);

        const logs = await prisma.medicineLog.findMany({
          where: {
            medicine: { userId: conn.patientId },
            scheduledTime: { gte: utcStart, lte: utcEnd },
          },
          select: { status: true },
        });

        const taken = logs.filter((l) => l.status === "TAKEN").length;
        const missed = logs.filter((l) => l.status === "MISSED").length;
        const pending = logs.filter(
          (l) => l.status === "PENDING" || l.status === "SNOOZED"
        ).length;
        const skipped = logs.filter((l) => l.status === "SKIPPED").length;
        const finalized = taken + missed;
        const completionRate =
          finalized > 0 ? Math.round((taken / finalized) * 100) : null;

        // Recent missed count (last 7 days)
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const recentMissed = await prisma.medicineLog.count({
          where: {
            medicine: { userId: conn.patientId },
            status: "MISSED",
            scheduledTime: { gte: weekAgo },
          },
        });

        return {
          connectionId: conn.id,
          relationship: conn.relationship,
          connectedAt: conn.connectedAt,
          patient: conn.patient,
          today: {
            total: logs.length,
            taken,
            missed,
            pending,
            skipped,
            completionRate,
          },
          recentMissed7d: recentMissed,
          needsAttention: missed > 0 || recentMissed >= 3,
        };
      })
    );

    return NextResponse.json({ success: true, data: patients });
  } catch (error) {
    console.error("GET /api/caregiver/patients error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch patients" },
      { status: 500 }
    );
  }
}
