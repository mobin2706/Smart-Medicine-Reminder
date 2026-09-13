import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/patient/caregiver-connections
 *
 * List the patient's caregiver connections (PENDING + ACTIVE).
 */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "PATIENT") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const connections = await prisma.caregiverConnection.findMany({
      where: {
        patientId: session.user.id,
        status: { in: ["PENDING", "ACTIVE"] },
        // Exclude self-referencing invitation placeholders
        NOT: { caregiverId: session.user.id },
      },
      include: {
        caregiver: {
          select: { id: true, name: true, email: true, profileImage: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Also get unclaimed invitations (where caregiverId === patientId)
    const pendingInvitations = await prisma.caregiverConnection.findMany({
      where: {
        patientId: session.user.id,
        caregiverId: session.user.id, // Unclaimed placeholder
        status: "PENDING",
        invitationCode: { not: null },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: {
        connections,
        pendingInvitations: pendingInvitations.map((inv) => ({
          id: inv.id,
          code: inv.invitationCode,
          expiresAt: inv.invitationExpiresAt,
          createdAt: inv.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("GET /api/patient/caregiver-connections error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch connections" },
      { status: 500 }
    );
  }
}
