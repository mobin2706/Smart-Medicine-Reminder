import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/get-authenticated-user";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// ─── GET /api/medicines/[id] ───

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Always scope to authenticated user — ownership check
    const medicine = await prisma.medicine.findFirst({
      where: {
        id,
        userId: user.id,
      },
      include: {
        schedules: {
          orderBy: { reminderTime: "asc" },
        },
      },
    });

    if (!medicine) {
      return NextResponse.json(
        { success: false, error: "Medicine not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: medicine });
  } catch (error) {
    console.error("GET /api/medicines/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch medicine" },
      { status: 500 }
    );
  }
}

// ─── PATCH /api/medicines/[id] ───

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role !== "PATIENT") {
      return NextResponse.json(
        { success: false, error: "Only patients can update medicines" },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Verify ownership
    const existing = await prisma.medicine.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Medicine not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      name,
      type,
      dosage,
      frequency,
      instructions,
      startDate,
      endDate,
      isActive,
      schedules,
    } = body;

    // ─── Server validation ───

    if (name !== undefined && !name?.trim()) {
      return NextResponse.json(
        { success: false, error: "Medicine name is required" },
        { status: 400 }
      );
    }

    if (dosage !== undefined && !dosage?.trim()) {
      return NextResponse.json(
        { success: false, error: "Dosage is required" },
        { status: 400 }
      );
    }

    if (
      endDate &&
      startDate &&
      new Date(endDate) < new Date(startDate)
    ) {
      return NextResponse.json(
        { success: false, error: "End date cannot be before start date" },
        { status: 400 }
      );
    }

    // ─── Update medicine + schedules in transaction ───

    const medicine = await prisma.$transaction(async (tx) => {
      // Build update data
      const updateData: Record<string, unknown> = {};
      if (name !== undefined) updateData.name = name.trim();
      if (type !== undefined) updateData.type = type;
      if (dosage !== undefined) updateData.dosage = dosage.trim();
      if (frequency !== undefined) updateData.frequency = frequency;
      if (instructions !== undefined)
        updateData.instructions = instructions?.trim() || null;
      if (startDate !== undefined)
        updateData.startDate = new Date(startDate);
      if (endDate !== undefined)
        updateData.endDate = endDate ? new Date(endDate) : null;
      if (isActive !== undefined) updateData.isActive = isActive;

      await tx.medicine.update({
        where: { id },
        data: updateData,
      });

      // If schedules provided, replace all
      if (schedules && Array.isArray(schedules)) {
        // Delete old schedules
        await tx.medicineSchedule.deleteMany({
          where: { medicineId: id },
        });

        // Create new schedules
        const scheduleData: { medicineId: string; reminderTime: string; dayOfWeek: number | null; isActive: boolean }[] = [];
        for (const schedule of schedules) {
          if (
            schedule.daysOfWeek &&
            Array.isArray(schedule.daysOfWeek) &&
            schedule.daysOfWeek.length > 0
          ) {
            for (const day of schedule.daysOfWeek) {
              scheduleData.push({
                medicineId: id,
                reminderTime: schedule.reminderTime,
                dayOfWeek: day,
                isActive: true,
              });
            }
          } else {
            scheduleData.push({
              medicineId: id,
              reminderTime: schedule.reminderTime,
              dayOfWeek: null,
              isActive: true,
            });
          }
        }

        await tx.medicineSchedule.createMany({ data: scheduleData });
      }

      return tx.medicine.findUnique({
        where: { id },
        include: { schedules: true },
      });
    });

    return NextResponse.json({ success: true, data: medicine });
  } catch (error) {
    console.error("PATCH /api/medicines/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update medicine" },
      { status: 500 }
    );
  }
}

// ─── DELETE /api/medicines/[id] ───

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role !== "PATIENT") {
      return NextResponse.json(
        { success: false, error: "Only patients can delete medicines" },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Verify ownership
    const existing = await prisma.medicine.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Medicine not found" },
        { status: 404 }
      );
    }

    // Delete medicine — cascades to schedules and logs (via onDelete: Cascade)
    await prisma.medicine.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Medicine deleted successfully",
    });
  } catch (error) {
    console.error("DELETE /api/medicines/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete medicine" },
      { status: 500 }
    );
  }
}
