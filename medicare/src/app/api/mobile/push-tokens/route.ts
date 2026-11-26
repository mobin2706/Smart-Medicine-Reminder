import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/get-authenticated-user";
import { prisma } from "@/lib/prisma";
import { Expo } from "expo-server-sdk";
import { transferTokenOwnership } from "@/lib/push-service";

/**
 * POST /api/mobile/push-tokens
 *
 * Register an Expo push token for the authenticated user.
 *
 * Account switching safety:
 * - If the token already exists for a DIFFERENT user, atomically transfers ownership
 *   and cancels all pending deliveries for the previous owner.
 * - If the token already exists for THIS user, updates lastSeenAt.
 * - Uses transactional ownership transfer to prevent race conditions.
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

    // Use transactional ownership transfer for account switching safety.
    // This atomically:
    // 1. Cancels pending deliveries for the previous owner (if different)
    // 2. Reassigns the token to the new owner
    // 3. Does NOT deactivate tokens belonging to the same user on other devices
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
 *
 * Also cancels any pending deliveries for this token to prevent
 * them from being sent after the user logs out.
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

    // Find the token (ownership check: must belong to this user)
    const token = await prisma.mobilePushToken.findFirst({
      where: {
        expoPushToken,
        userId: user.id,
      },
      select: { id: true },
    });

    if (token) {
      // Use a transaction to deactivate token and cancel pending deliveries
      await prisma.$transaction([
        prisma.mobilePushToken.update({
          where: { id: token.id },
          data: {
            isActive: false,
            disabledAt: new Date(),
          },
        }),
        prisma.pushDelivery.updateMany({
          where: {
            mobilePushTokenId: token.id,
            status: { in: ["PENDING", "PROCESSING"] },
          },
          data: {
            status: "FAILED",
            claimedAt: null,
            expoErrorMessage: "Token deactivated on logout",
          },
        }),
      ]);
    }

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
