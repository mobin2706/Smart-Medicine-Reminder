import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/get-authenticated-user";
import { prisma } from "@/lib/prisma";
import {
  isValidTransition,
  isFinalState,
  SNOOZE_DURATIONS,
  type SnoozeDuration,
} from "@/lib/reminder-constants";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/medicine-logs/[id]/snooze
 *
 * Snooze a dose for a specified duration.
 * Body: { duration: 5 | 10 | 15 | 30 }
 */
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Parse body
    const body = await request.json();
    const duration = body.duration as number;

    if (!SNOOZE_DURATIONS.includes(duration as SnoozeDuration)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid snooze duration. Allowed: ${SNOOZE_DURATIONS.join(", ")} minutes`,
        },
        { status: 400 }
      );
    }

    // Fetch log with ownership check
    const log = await prisma.medicineLog.findUnique({
      where: { id },
      include: {
        medicine: {
          select: { userId: true },
        },
      },
    });

    if (!log || log.medicine.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: "Medicine log not found" },
        { status: 404 }
      );
    }

    if (isFinalState(log.status)) {
      return NextResponse.json(
        {
          success: false,
          error: "This dose has already been recorded",
        },
        { status: 409 }
      );
    }

    if (!isValidTransition(log.status, "SNOOZED")) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot snooze from ${log.status} status`,
        },
        { status: 400 }
      );
    }

    const snoozedUntil = new Date(
      Date.now() + duration * 60 * 1000
    );

    const updated = await prisma.medicineLog.update({
      where: { id },
      data: {
        status: "SNOOZED",
        snoozedUntil,
      },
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
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("POST /api/medicine-logs/[id]/snooze error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to snooze dose" },
      { status: 500 }
    );
  }
}
