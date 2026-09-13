import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * DELETE /api/patient/caregiver-connections/[id]
 * Disconnect an active caregiver connection (hard delete).
 */
export async function DELETE(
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
      },
    });

    if (!connection) {
      return NextResponse.json(
        { success: false, error: "Connection not found" },
        { status: 404 }
      );
    }

    await prisma.caregiverConnection.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/patient/caregiver-connections/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to disconnect caregiver" },
      { status: 500 }
    );
  }
}
