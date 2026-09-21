import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/caregiver/notifications/[id]/acknowledge
 *
 * Caregiver acknowledges a missed-dose alert.
 * Sets acknowledgedAt timestamp. Does NOT change the MedicineLog.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "CAREGIVER") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Only the caregiver who owns this notification can acknowledge it
    const notification = await prisma.notification.findFirst({
      where: {
        id,
        userId: session.user.id,
        type: "CAREGIVER_ALERT",
      },
    });

    if (!notification) {
      return NextResponse.json(
        { success: false, error: "Alert not found" },
        { status: 404 }
      );
    }

    if (notification.acknowledgedAt) {
      return NextResponse.json(
        { success: false, error: "Already acknowledged" },
        { status: 409 }
      );
    }

    await prisma.notification.update({
      where: { id },
      data: {
        acknowledgedAt: new Date(),
        isRead: true,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("POST /api/caregiver/notifications/[id]/acknowledge error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to acknowledge alert" },
      { status: 500 }
    );
  }
}
