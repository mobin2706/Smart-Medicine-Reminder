/**
 * MediCare Mobile — Push Notification Service (Phase 3)
 *
 * Handles:
 * - Android notification channel setup
 * - Notification permission requests
 * - Expo push token acquisition
 * - Token registration with the MediCare backend
 * - Token deactivation on logout
 *
 * IMPORTANT: This service does NOT schedule local medication reminders.
 * All medicine reminders are remote-push driven by the existing backend.
 */

import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { api } from "../lib/api";

// ─── Constants ───

const ANDROID_CHANNEL_ID = "medicine-reminders";

// ─── Types ───

export type PushPermissionStatus = "granted" | "denied" | "undetermined";

export interface PushRegistrationResult {
  success: boolean;
  token?: string;
  error?: string;
  permissionStatus?: PushPermissionStatus;
}

// ─── Android Notification Channel ───

/**
 * Create the Android notification channel for medicine reminders.
 * Must be called before any notifications are displayed.
 */
export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: "Medicine Reminders",
      description: "Notifications for scheduled medicine reminders and missed doses.",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#1a7fd4",
      sound: "default",
      enableVibrate: true,
      enableLights: true,
    });
  }
}

// ─── Permission Handling ───

/**
 * Check current notification permission status.
 */
export async function getPermissionStatus(): Promise<PushPermissionStatus> {
  const { status } = await Notifications.getPermissionsAsync();
  return status as PushPermissionStatus;
}

/**
 * Check current notification permission status and whether the OS allows prompting again.
 */
export async function getPermissionDetails(): Promise<{
  status: PushPermissionStatus;
  canAskAgain: boolean;
}> {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  return {
    status: status as PushPermissionStatus,
    canAskAgain: canAskAgain ?? true,
  };
}

/**
 * Request notification permission from the user.
 * Returns the permission status after the request.
 */
export async function requestPermission(): Promise<PushPermissionStatus> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();

  if (existingStatus === "granted") {
    return "granted";
  }

  const { status } = await Notifications.requestPermissionsAsync();
  return status as PushPermissionStatus;
}

// ─── Push Token ───

/**
 * Get the Expo push token for this device.
 * Requires notification permission to be granted first.
 *
 * Uses the EAS projectId from app config. If EAS hasn't been configured,
 * this will fail and the error will be surfaced to the caller.
 */
export async function getExpoPushToken(): Promise<string | null> {
  // Push tokens only work on physical devices
  if (!Device.isDevice) {
    console.warn("Push notifications require a physical device.");
    return null;
  }

  try {
    // Get projectId from Expo config
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;

    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: projectId || undefined,
    });

    return tokenData.data;
  } catch (error) {
    console.error("Failed to get Expo push token:", error);
    return null;
  }
}

// ─── Backend Registration ───

/**
 * Register a push token with the MediCare backend.
 * Idempotent: safe to call multiple times.
 */
export async function registerTokenWithBackend(
  expoPushToken: string
): Promise<boolean> {
  try {
    const result = await api.post("/api/mobile/push-tokens", {
      expoPushToken,
      platform: Platform.OS,
    });

    return result.success === true;
  } catch {
    return false;
  }
}

/**
 * Deactivate the current push token on the backend.
 * Called during logout so the next user on this device doesn't get notifications
 * for the previous account.
 *
 * Best-effort: failure should not block logout.
 */
export async function deactivateTokenOnBackend(
  expoPushToken: string
): Promise<void> {
  try {
    await api.delete("/api/mobile/push-tokens", {
      body: { expoPushToken },
    });
  } catch {
    // Best effort — don't block logout
  }
}

// ─── Full Registration Flow ───

/**
 * Complete push notification registration flow:
 * 1. Set up Android notification channel
 * 2. Check/request permission
 * 3. Get Expo push token
 * 4. Register token with backend
 *
 * Returns the registration result with token and status info.
 */
export async function registerForPushNotifications(): Promise<PushRegistrationResult> {
  try {
    // 1. Set up notification channel
    await setupNotificationChannel();

    // 2. Check permission
    let permissionStatus = await getPermissionStatus();

    if (permissionStatus !== "granted") {
      permissionStatus = await requestPermission();
    }

    if (permissionStatus !== "granted") {
      return {
        success: false,
        permissionStatus,
        error: "Notification permission not granted.",
      };
    }

    // 3. Get push token
    const token = await getExpoPushToken();

    if (!token) {
      return {
        success: false,
        permissionStatus,
        error: "Unable to obtain push token. Push notifications require a physical device with proper EAS configuration.",
      };
    }

    // 4. Register with backend
    const registered = await registerTokenWithBackend(token);

    if (!registered) {
      return {
        success: false,
        token,
        permissionStatus,
        error: "Failed to register push token with server. Will retry on next app launch.",
      };
    }

    return {
      success: true,
      token,
      permissionStatus,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Push registration failed.",
    };
  }
}
