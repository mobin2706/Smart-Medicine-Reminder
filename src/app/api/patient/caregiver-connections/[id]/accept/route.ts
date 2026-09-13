import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/patient/caregiver-connections/[id]/accept
 * Accept a pending caregiver connection request.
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
        NOT: { caregiverId: session.user.id }, // Must be claimed by a caregiver
      },
    });

    if (!connection) {
      return NextResponse.json(
        { success: false, error: "Connection request not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.caregiverConnection.update({
      where: { id },
      data: {
        status: "ACTIVE",
        connectedAt: new Date(),
        invitationCode: null, // Clear the code
        invitationExpiresAt: null,
      },
    });

    // Notify caregiver
    await prisma.notification.create({
      data: {
        userId: connection.caregiverId,
        type: "CONNECTION_REQUEST",
        title: "Connection Accepted",
        message: `${session.user.name} accepted your caregiver connection request.`,
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("POST /api/patient/caregiver-connections/[id]/accept error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to accept connection" },
      { status: 500 }
    );
  }
}
