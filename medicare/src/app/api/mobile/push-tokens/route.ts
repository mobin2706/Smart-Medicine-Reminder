import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/get-authenticated-user";
import { prisma } from "@/lib/prisma";
import { Expo } from "expo-server-sdk";

/**
 * POST /api/mobile/push-tokens
 *
 * Register an Expo push token for the authenticated user.
 * Idempotent: if the token already exists for this user, update lastSeenAt.
 * If the token exists for a different user, reassign it (device changed accounts).
 *
 * Body: { expoPushToken: string, platform?: "android" | "ios" }
 */
export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Only PATIENT role can register for push notifications in Phase 3
    if (user.role !== "PATIENT") {
      return NextResponse.json(
        { success: false, error: "Push notifications are only available for patients." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { expoPushToken, platform } = body;

    // Validate required fields
    if (!expoPushToken || typeof expoPushToken !== "string") {
      return NextResponse.json(
        { success: false, error: "expoPushToken is required." },
        { status: 400 }
      );
    }

    // Validate Expo push token format
    if (!Expo.isExpoPushToken(expoPushToken)) {
      return NextResponse.json(
        { success: false, error: "Invalid Expo push token format." },
        { status: 400 }
      );
    }

    // Validate platform
    const validPlatform = platform === "ios" ? "ios" : "android";

    // Upsert: create or update the token registration
    // Uses the unique expoPushToken constraint
    await prisma.mobilePushToken.upsert({
      where: { expoPushToken },
      update: {
        userId: user.id, // Reassign if device switched accounts
        platform: validPlatform,
        isActive: true,
        lastSeenAt: new Date(),
        disabledAt: null, // Re-enable if previously disabled
      },
      create: {
        userId: user.id,
        expoPushToken,
        platform: validPlatform,
        isActive: true,
        lastSeenAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Push token registered successfully.",
    });
  } catch (error) {
    console.error("POST /api/mobile/push-tokens error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to register push token." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/mobile/push-tokens
 *
 * Deactivate the authenticated user's push token on this device.
 * Used during logout to stop notifications for the previous account.
 *
 * Body: { expoPushToken: string }
 */
export async function DELETE(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { expoPushToken } = body;

    if (!expoPushToken || typeof expoPushToken !== "string") {
      return NextResponse.json(
        { success: false, error: "expoPushToken is required." },
        { status: 400 }
      );
    }

    // Only deactivate if the token belongs to this user
    await prisma.mobilePushToken.updateMany({
      where: {
        expoPushToken,
        userId: user.id, // Ownership check
      },
      data: {
        isActive: false,
        disabledAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Push token deactivated.",
    });
  } catch (error) {
    console.error("DELETE /api/mobile/push-tokens error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to deactivate push token." },
      { status: 500 }
    );
  }
}
