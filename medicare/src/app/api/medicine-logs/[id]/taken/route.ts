import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/get-authenticated-user";
import { prisma } from "@/lib/prisma";
import { isValidTransition, isFinalState } from "@/lib/reminder-constants";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/medicine-logs/[id]/taken
 *
 * Mark a dose as TAKEN. Validates ownership and state transition.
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

    // Fetch log with ownership verification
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

    // Check if already finalized
    if (isFinalState(log.status)) {
      return NextResponse.json(
        {
          success: false,
          error: "This dose has already been recorded",
        },
        { status: 409 }
      );
    }

    // Validate transition
    if (!isValidTransition(log.status, "TAKEN")) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot change status from ${log.status} to TAKEN`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.medicineLog.update({
      where: { id },
      data: {
        status: "TAKEN",
        takenAt: new Date(),
        snoozedUntil: null,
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
    console.error("POST /api/medicine-logs/[id]/taken error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to mark dose as taken" },
      { status: 500 }
    );
  }
}
