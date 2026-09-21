import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/promotions
 *
 * Patient-facing — returns only currently displayable promotions.
 *
 * Filters:
 *   isActive = true
 *   startDate <= now
 *   endDate is null OR endDate >= now
 *
 * Returns max 3 promotions, sorted by priority DESC.
 * Only exposes fields needed by the promotion card UI.
 */
export async function GET() {
  try {
    const now = new Date();

    const promotions = await prisma.promotion.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        OR: [
          { endDate: null },
          { endDate: { gte: now } },
        ],
      },
      select: {
        id: true,
        title: true,
        description: true,
        companyName: true,
        medicineName: true,
        imageUrl: true,
        label: true,
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      take: 3,
    });

    return NextResponse.json({ success: true, data: promotions });
  } catch (error) {
    console.error("GET /api/promotions error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch promotions" },
      { status: 500 }
    );
  }
}
