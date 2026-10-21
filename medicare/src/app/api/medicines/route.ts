import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/get-authenticated-user";
import { prisma } from "@/lib/prisma";

// ─── GET /api/medicines ───
// List authenticated patient's medicines

export async function GET(request: Request) {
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
        { success: false, error: "Only patients can access medicines" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const filter = searchParams.get("filter") || "all";

    // Build where clause — always scoped to authenticated user
    const where: Record<string, unknown> = {
      userId: user.id,
    };

    if (search) {
      where.name = { contains: search, mode: "insensitive" };
    }

    if (filter === "active") {
      where.isActive = true;
    } else if (filter === "paused") {
      where.isActive = false;
    } else if (filter === "ongoing") {
      where.isActive = true;
      where.endDate = null;
    }

    const medicines = await prisma.medicine.findMany({
      where,
      include: {
        schedules: {
          select: {
            id: true,
            reminderTime: true,
            dayOfWeek: true,
            isActive: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: medicines });
  } catch (error) {
    console.error("GET /api/medicines error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch medicines" },
      { status: 500 }
    );
  }
}

// ─── POST /api/medicines ───
// Create a new medicine with schedules (Prisma transaction)

export async function POST(request: Request) {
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
        { success: false, error: "Only patients can create medicines" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, type, dosage, frequency, instructions, startDate, endDate, schedules } =
      body;

    // ─── Server validation ───

    if (!name?.trim()) {
      return NextResponse.json(
        { success: false, error: "Medicine name is required" },
        { status: 400 }
      );
    }

    if (!dosage?.trim()) {
      return NextResponse.json(
        { success: false, error: "Dosage is required" },
        { status: 400 }
      );
    }

    if (!type) {
      return NextResponse.json(
        { success: false, error: "Medicine type is required" },
        { status: 400 }
      );
    }

    if (!startDate) {
      return NextResponse.json(
        { success: false, error: "Start date is required" },
        { status: 400 }
      );
    }

    if (!schedules || !Array.isArray(schedules) || schedules.length === 0) {
      return NextResponse.json(
        { success: false, error: "At least one reminder time is required" },
        { status: 400 }
      );
    }

    // Validate each schedule entry
    for (const schedule of schedules) {
      if (!schedule.reminderTime || !/^\d{2}:\d{2}$/.test(schedule.reminderTime)) {
        return NextResponse.json(
          { success: false, error: "Invalid reminder time format" },
          { status: 400 }
        );
      }
    }

    if (endDate && new Date(endDate) < new Date(startDate)) {
      return NextResponse.json(
        { success: false, error: "End date cannot be before start date" },
        { status: 400 }
      );
    }

    // ─── Create medicine + schedules in transaction ───

    const medicine = await prisma.$transaction(async (tx) => {
      const med = await tx.medicine.create({
        data: {
          userId: user.id, // Always from authenticated user, never from client
          name: name.trim(),
          type,
          dosage: dosage.trim(),
          frequency: frequency || "Once daily",
          instructions: instructions?.trim() || null,
          startDate: new Date(startDate),
          endDate: endDate ? new Date(endDate) : null,
          isActive: true,
        },
      });

      // Create schedule entries
      const scheduleData: { medicineId: string; reminderTime: string; dayOfWeek: number | null; isActive: boolean }[] = [];
      for (const schedule of schedules) {
        if (schedule.daysOfWeek && Array.isArray(schedule.daysOfWeek) && schedule.daysOfWeek.length > 0) {
          // Create one schedule entry per day
          for (const day of schedule.daysOfWeek) {
            scheduleData.push({
              medicineId: med.id,
              reminderTime: schedule.reminderTime,
              dayOfWeek: day,
              isActive: true,
            });
          }
        } else {
          // Every day — null dayOfWeek
          scheduleData.push({
            medicineId: med.id,
            reminderTime: schedule.reminderTime,
            dayOfWeek: null,
            isActive: true,
          });
        }
      }

      await tx.medicineSchedule.createMany({ data: scheduleData });

      return tx.medicine.findUnique({
        where: { id: med.id },
        include: { schedules: true },
      });
    });

    return NextResponse.json(
      { success: true, data: medicine },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/medicines error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create medicine" },
      { status: 500 }
    );
  }
}
