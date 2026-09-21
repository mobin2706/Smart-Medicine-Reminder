import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/admin/promotions/[id]
 * Admin-only — get a single promotion for editing.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const promotion = await prisma.promotion.findUnique({ where: { id } });

    if (!promotion) {
      return NextResponse.json({ success: false, error: "Promotion not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: promotion });
  } catch (error) {
    console.error("GET /api/admin/promotions/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch promotion" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/promotions/[id]
 * Admin-only — update a promotion.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const existing = await prisma.promotion.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ success: false, error: "Promotion not found" }, { status: 404 });
    }

    const body = await request.json();
    const errors = validateUpdate(body);
    if (errors.length > 0) {
      return NextResponse.json({ success: false, errors }, { status: 400 });
    }

    // Build update data — only include provided fields
    const data: Record<string, unknown> = {};

    if (body.title !== undefined) data.title = body.title.trim();
    if (body.description !== undefined) data.description = body.description?.trim() || null;
    if (body.companyName !== undefined) data.companyName = body.companyName.trim();
    if (body.medicineName !== undefined) data.medicineName = body.medicineName?.trim() || null;
    if (body.imageUrl !== undefined) data.imageUrl = body.imageUrl?.trim() || null;
    if (body.label !== undefined) data.label = body.label.trim();
    if (body.startDate !== undefined) data.startDate = new Date(body.startDate);
    if (body.endDate !== undefined) data.endDate = body.endDate ? new Date(body.endDate) : null;
    if (body.isActive !== undefined) data.isActive = body.isActive;
    if (body.priority !== undefined) data.priority = Math.min(100, Math.max(0, body.priority));

    // Validate endDate >= startDate
    const effectiveStart = data.startDate ? new Date(data.startDate as string) : existing.startDate;
    const effectiveEnd = data.endDate !== undefined ? (data.endDate ? new Date(data.endDate as string) : null) : existing.endDate;

    if (effectiveEnd && effectiveEnd < effectiveStart) {
      return NextResponse.json(
        { success: false, errors: ["End date must not be before start date"] },
        { status: 400 }
      );
    }

    const promotion = await prisma.promotion.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, data: promotion });
  } catch (error) {
    console.error("PATCH /api/admin/promotions/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update promotion" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/promotions/[id]
 * Admin-only — permanently delete a promotion.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const existing = await prisma.promotion.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ success: false, error: "Promotion not found" }, { status: 404 });
    }

    await prisma.promotion.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/promotions/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete promotion" },
      { status: 500 }
    );
  }
}

// ─── Validation ───

function validateUpdate(body: Record<string, unknown>): string[] {
  const errors: string[] = [];

  if (body.title !== undefined) {
    if (typeof body.title !== "string" || body.title.trim().length === 0) {
      errors.push("Title cannot be empty");
    } else if (body.title.trim().length > 120) {
      errors.push("Title must be 120 characters or less");
    }
  }

  if (body.companyName !== undefined) {
    if (typeof body.companyName !== "string" || body.companyName.trim().length === 0) {
      errors.push("Company name cannot be empty");
    } else if (body.companyName.trim().length > 120) {
      errors.push("Company name must be 120 characters or less");
    }
  }

  if (body.description !== undefined && typeof body.description === "string" && body.description.trim().length > 500) {
    errors.push("Description must be 500 characters or less");
  }

  if (body.imageUrl !== undefined && body.imageUrl) {
    try {
      new URL(body.imageUrl as string);
    } catch {
      errors.push("Image URL must be a valid URL");
    }
  }

  if (body.startDate !== undefined && isNaN(new Date(body.startDate as string).getTime())) {
    errors.push("Start date must be a valid date");
  }

  if (body.endDate !== undefined && body.endDate && isNaN(new Date(body.endDate as string).getTime())) {
    errors.push("End date must be a valid date");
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
