import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/patient/caregiver-connections/[id]/reject
 * Reject a pending caregiver connection request.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "PATIENT") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const connection = await prisma.caregiverConnection.findFirst({
      where: {
        id,
        patientId: session.user.id,
        status: "PENDING",
      },
    });

    if (!connection) {
      return NextResponse.json(
        { success: false, error: "Connection request not found" },
        { status: 404 }
      );
    }

    await prisma.caregiverConnection.update({
      where: { id },
      data: {
        status: "REJECTED",
        invitationCode: null,
        invitationExpiresAt: null,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("POST /api/patient/caregiver-connections/[id]/reject error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to reject connection" },
      { status: 500 }
    );
  }
}
