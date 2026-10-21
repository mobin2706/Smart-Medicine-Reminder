import { NextResponse } from "next/server";
import { rotateRefreshToken, createAccessToken } from "@/lib/mobile-auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/mobile/auth/refresh
 *
 * Refresh an expired access token using a valid refresh token.
 * Atomically rotates the refresh token (revoke old + create new).
 *
 * If the refresh token is invalid, expired, or already revoked → 401.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { refreshToken } = body;

    if (!refreshToken) {
      return NextResponse.json(
        { success: false, error: "Refresh token is required" },
        { status: 400 }
      );
    }

    // Atomically rotate the refresh token
    const result = await rotateRefreshToken(refreshToken);

    if (!result) {
      return NextResponse.json(
        { success: false, error: "Invalid or expired refresh token" },
        { status: 401 }
      );
    }

    // Fetch current user data for the new access token
    const user = await prisma.user.findUnique({
      where: { id: result.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        timezone: true,
        profileImage: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 401 }
      );
    }

    // Generate new access token
    const accessToken = await createAccessToken({
      id: user.id,
      role: user.role,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        timezone: user.timezone,
        profileImage: user.profileImage,
      },
      accessToken,
      refreshToken: result.rawToken,
    });
  } catch (error) {
    console.error("POST /api/mobile/auth/refresh error:", error);
    return NextResponse.json(
      { success: false, error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
