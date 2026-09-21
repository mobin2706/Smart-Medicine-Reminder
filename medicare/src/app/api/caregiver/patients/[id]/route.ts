import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/caregiver/patients/[id]
 *
 * Get detailed patient overview for a connected caregiver.
 * Includes today's schedule with dose statuses, medicines, and adherence summary.
 * READ-ONLY — no mutations allowed.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "CAREGIVER") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id: patientId } = await params;

    // Verify ACTIVE connection exists
    const connection = await prisma.caregiverConnection.findFirst({
      where: {
        caregiverId: session.user.id,
        patientId,
        status: "ACTIVE",
      },
    });

    if (!connection) {
      return NextResponse.json(
        { success: false, error: "No active connection to this patient" },
        { status: 403 }
      );
    }

    // Get patient info (limited fields)
    const patient = await prisma.user.findUnique({
      where: { id: patientId },
      select: {
        id: true,
        name: true,
        email: true,
        profileImage: true,
        timezone: true,
      },
    });

    if (!patient) {
      return NextResponse.json(
        { success: false, error: "Patient not found" },
        { status: 404 }
      );
    }

    const tz = patient.timezone || "Asia/Kolkata";
    const now = new Date();
    const userNow = new Date(now.toLocaleString("en-US", { timeZone: tz }));
    const todayStart = new Date(userNow);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(userNow);
    todayEnd.setHours(23, 59, 59, 999);
    const utcOffset = now.getTime() - userNow.getTime();
    const utcStart = new Date(todayStart.getTime() + utcOffset);
    const utcEnd = new Date(todayEnd.getTime() + utcOffset);

    // Today's logs with medicine details
    const todayLogs = await prisma.medicineLog.findMany({
      where: {
        medicine: { userId: patientId },
        scheduledTime: { gte: utcStart, lte: utcEnd },
      },
      include: {
        medicine: {
          select: { id: true, name: true, type: true, dosage: true },
        },
      },
      orderBy: { scheduledTime: "asc" },
    });

    // Active medicines
    const medicines = await prisma.medicine.findMany({
      where: { userId: patientId },
      include: {
        schedules: { where: { isActive: true } },
      },
      orderBy: { name: "asc" },
    });

    // 7-day adherence
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekLogs = await prisma.medicineLog.findMany({
      where: {
        medicine: { userId: patientId },
        scheduledTime: { gte: weekAgo },
        status: { in: ["TAKEN", "MISSED", "SKIPPED"] },
      },
      select: { status: true },
    });

    const weekTaken = weekLogs.filter((l) => l.status === "TAKEN").length;
    const weekMissed = weekLogs.filter((l) => l.status === "MISSED").length;
    const weekSkipped = weekLogs.filter((l) => l.status === "SKIPPED").length;
    const weekFinalized = weekTaken + weekMissed;
    const weekCompletionRate =
      weekFinalized > 0 ? Math.round((weekTaken / weekFinalized) * 100) : null;

    // Today summary
    const todayTaken = todayLogs.filter((l) => l.status === "TAKEN").length;
    const todayMissed = todayLogs.filter((l) => l.status === "MISSED").length;
    const todayPending = todayLogs.filter(
      (l) => l.status === "PENDING" || l.status === "SNOOZED"
    ).length;
    const todayFinalized = todayTaken + todayMissed;
    const todayCompletionRate =
      todayFinalized > 0
        ? Math.round((todayTaken / todayFinalized) * 100)
        : null;

    return NextResponse.json({
      success: true,
      data: {
        patient,
        connection: {
          id: connection.id,
          relationship: connection.relationship,
          connectedAt: connection.connectedAt,
        },
        today: {
          total: todayLogs.length,
          taken: todayTaken,
          missed: todayMissed,
          pending: todayPending,
          completionRate: todayCompletionRate,
          logs: todayLogs,
        },
        week: {
          taken: weekTaken,
          missed: weekMissed,
          skipped: weekSkipped,
          completionRate: weekCompletionRate,
        },
        medicines,
      },
    });
  } catch (error) {
    console.error("GET /api/caregiver/patients/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch patient details" },
      { status: 500 }
    );
  }
}
