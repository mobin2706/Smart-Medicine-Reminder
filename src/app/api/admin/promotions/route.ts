import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/admin/promotions
 *
 * Admin-only — returns all promotions for management (active, inactive,
 * scheduled, expired) with computed status.
 */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const promotions = await prisma.promotion.findMany({
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });

    const now = new Date();

    const data = promotions.map((p) => ({
      ...p,
      computedStatus: computeStatus(p, now),
    }));

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("GET /api/admin/promotions error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch promotions" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/promotions
 *
 * Admin-only — create a new promotion.
 */
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const errors = validatePromotion(body);
    if (errors.length > 0) {
      return NextResponse.json({ success: false, errors }, { status: 400 });
    }

    const promotion = await prisma.promotion.create({
      data: {
        title: body.title.trim(),
        description: body.description?.trim() || null,
        companyName: body.companyName.trim(),
        medicineName: body.medicineName?.trim() || null,
        imageUrl: body.imageUrl?.trim() || null,
        label: body.label?.trim() || "Sponsored",
        startDate: new Date(body.startDate),
        endDate: body.endDate ? new Date(body.endDate) : null,
        isActive: body.isActive !== undefined ? body.isActive : true,
        priority: typeof body.priority === "number" ? Math.min(100, Math.max(0, body.priority)) : 0,
      },
    });

    return NextResponse.json({ success: true, data: promotion }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/promotions error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create promotion" },
      { status: 500 }
    );
  }
}

// ─── Helpers ───

function computeStatus(
  p: { isActive: boolean; startDate: Date; endDate: Date | null },
  now: Date
): string {
  if (!p.isActive) return "INACTIVE";
  if (now < p.startDate) return "SCHEDULED";
  if (p.endDate && now > p.endDate) return "EXPIRED";
  return "ACTIVE";
}

function validatePromotion(body: Record<string, unknown>): string[] {
  const errors: string[] = [];

  if (!body.title || typeof body.title !== "string" || body.title.trim().length === 0) {
    errors.push("Title is required");
  } else if (body.title.trim().length > 120) {
    errors.push("Title must be 120 characters or less");
  }

  if (!body.companyName || typeof body.companyName !== "string" || body.companyName.trim().length === 0) {
    errors.push("Company name is required");
  } else if (body.companyName.trim().length > 120) {
    errors.push("Company name must be 120 characters or less");
  }

  if (body.description && typeof body.description === "string" && body.description.trim().length > 500) {
    errors.push("Description must be 500 characters or less");
  }

  if (body.imageUrl && typeof body.imageUrl === "string") {
    try {
      new URL(body.imageUrl);
    } catch {
      errors.push("Image URL must be a valid URL");
    }
  }

  if (!body.startDate) {
    errors.push("Start date is required");
  } else if (isNaN(new Date(body.startDate as string).getTime())) {
    errors.push("Start date must be a valid date");
  }

  if (body.endDate) {
    if (isNaN(new Date(body.endDate as string).getTime())) {
      errors.push("End date must be a valid date");
    } else if (body.startDate && new Date(body.endDate as string) < new Date(body.startDate as string)) {
      errors.push("End date must not be before start date");
    }
  }

  if (body.priority !== undefined) {
    if (typeof body.priority !== "number" || !Number.isInteger(body.priority)) {
      errors.push("Priority must be an integer");
    } else if (body.priority < 0 || body.priority > 100) {
      errors.push("Priority must be between 0 and 100");
    }
  }

  return errors;
}
