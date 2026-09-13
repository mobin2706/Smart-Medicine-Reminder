import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/caregiver/connect
 *
 * Caregiver enters an invitation code to connect with a patient.
 * Validates the code, checks expiry, prevents self-connect and duplicates.
 */
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "CAREGIVER") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { code } = body;

    if (!code || typeof code !== "string") {
      return NextResponse.json(
        { success: false, error: "Invitation code is required" },
        { status: 400 }
      );
    }

    // Find the invitation
    const invitation = await prisma.caregiverConnection.findFirst({
      where: {
        invitationCode: code.trim().toUpperCase(),
        status: "PENDING",
      },
      include: {
        patient: { select: { id: true, name: true } },
      },
    });

    if (!invitation) {
      return NextResponse.json(
        { success: false, error: "Invalid or expired invitation code" },
        { status: 404 }
      );
    }

    // Check expiry
    if (invitation.invitationExpiresAt && new Date() > invitation.invitationExpiresAt) {
      // Clean up expired invitation
      await prisma.caregiverConnection.delete({ where: { id: invitation.id } });
      return NextResponse.json(
        { success: false, error: "This invitation code has expired" },
        { status: 410 }
      );
    }

    // Prevent self-connection
    if (invitation.patientId === session.user.id) {
      return NextResponse.json(
        { success: false, error: "You cannot connect to yourself" },
        { status: 400 }
      );
    }

    // Check for existing ACTIVE connection
    const existingActive = await prisma.caregiverConnection.findFirst({
      where: {
        patientId: invitation.patientId,
        caregiverId: session.user.id,
        status: "ACTIVE",
      },
    });

    if (existingActive) {
      return NextResponse.json(
        { success: false, error: "You are already connected to this patient" },
        { status: 409 }
      );
    }

    // Claim the invitation — replace the placeholder caregiverId
    const connection = await prisma.caregiverConnection.update({
      where: { id: invitation.id },
      data: {
        caregiverId: session.user.id,
      },
      include: {
        patient: { select: { id: true, name: true } },
      },
    });

    // Notify patient about the connection request
    await prisma.notification.create({
      data: {
        userId: invitation.patientId,
        type: "CONNECTION_REQUEST",
        title: "Caregiver Connection Request",
        message: `${session.user.name} wants to connect as your caregiver. Review and accept to allow them to monitor your medicine schedule.`,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: connection.id,
        patientName: connection.patient.name,
        status: connection.status,
      },
    });
  } catch (error) {
    console.error("POST /api/caregiver/connect error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to connect" },
      { status: 500 }
    );
  }
}
