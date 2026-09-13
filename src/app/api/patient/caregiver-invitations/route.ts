import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

/**
 * POST /api/patient/caregiver-invitations
 *
 * Generate a random 8-char invitation code for a caregiver to connect.
 * Creates a PENDING CaregiverConnection with the patient as owner.
 * Code expires in 24 hours.
 */
export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    // Only patients can generate invitation codes
    if (session.user.role !== "PATIENT") {
      return NextResponse.json({ success: false, error: "Only patients can generate invitation codes" }, { status: 403 });
    }

    // Generate 8-char alphanumeric code
    const code = `MED-${crypto.randomBytes(4).toString("hex").toUpperCase().slice(0, 6)}`;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Create a placeholder connection (caregiverId will be set when claimed)
    // We store it as an invitation record
    const invitation = await prisma.caregiverConnection.create({
      data: {
        patientId: session.user.id,
        caregiverId: session.user.id, // Temporary — will be replaced when claimed
        invitationCode: code,
        invitationExpiresAt: expiresAt,
        status: "PENDING",
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: invitation.id,
        code,
        expiresAt: expiresAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("POST /api/patient/caregiver-invitations error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate invitation" },
      { status: 500 }
    );
  }
}
