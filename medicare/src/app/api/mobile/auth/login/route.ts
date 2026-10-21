import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createAccessToken, createRefreshToken } from "@/lib/mobile-auth";

/**
 * POST /api/mobile/auth/login
 *
 * Authenticate a mobile user with email + password.
 * Reuses the same bcrypt password verification as Auth.js.
 *
 * Returns access token + refresh token + safe user info.
 * ADMIN users are rejected — admin access is web-only.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
        timezone: true,
        profileImage: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Email or password is incorrect" },
        { status: 401 }
      );
    }

    // Verify password using the same bcrypt logic as Auth.js
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, error: "Email or password is incorrect" },
        { status: 401 }
      );
    }

    // Reject ADMIN — admin access is web-only
    if (user.role === "ADMIN") {
      return NextResponse.json(
        {
          success: false,
          error: "Admin access is available from the web application.",
        },
        { status: 403 }
      );
    }

    // Generate tokens
    const accessToken = await createAccessToken({
      id: user.id,
      role: user.role,
    });
    const refreshToken = await createRefreshToken(user.id);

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
      refreshToken,
    });
  } catch (error) {
    console.error("POST /api/mobile/auth/login error:", error);
    return NextResponse.json(
      { success: false, error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
