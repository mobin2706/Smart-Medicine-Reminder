import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/get-authenticated-user";
import { Expo } from "expo-server-sdk";
import {
  transferTokenOwnership,
  deactivateTokenForUser,
} from "@/lib/push-service";

/**
 * POST /api/mobile/push-tokens
 *
 * Register an Expo push token for the authenticated user.
 *
 * Account switching safety:
 * - If the token already exists for a DIFFERENT user, atomically transfers ownership
 *   and cancels all pending/processing deliveries for the previous owner.
 * - If the token already exists for THIS user, updates lastSeenAt and re-activates it.
 * - Does not deactivate tokens belonging to the same user on other devices.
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

    await transferTokenOwnership(expoPushToken, user.id, validPlatform);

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
 * Also cancels outstanding pending/processing deliveries for this token.
 * Does not touch tokens belonging to this user on other devices.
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

    await deactivateTokenForUser(expoPushToken, user.id);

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
