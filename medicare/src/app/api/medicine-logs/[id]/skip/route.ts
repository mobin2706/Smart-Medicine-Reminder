import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/get-authenticated-user";
import { prisma } from "@/lib/prisma";
import { isValidTransition, isFinalState } from "@/lib/reminder-constants";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/medicine-logs/[id]/skip
 *
 * Skip a dose. Optionally accepts { reason: string }.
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

    // Parse optional reason
    let reason: string | null = null;
    try {
      const body = await request.json();
      reason = body.reason || null;
    } catch {
      // No body — that's fine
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

    if (!isValidTransition(log.status, "SKIPPED")) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot skip from ${log.status} status`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.medicineLog.update({
      where: { id },
      data: {
        status: "SKIPPED",
        skippedReason: reason,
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
    console.error("POST /api/medicine-logs/[id]/skip error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to skip dose" },
      { status: 500 }
    );
  }
}
