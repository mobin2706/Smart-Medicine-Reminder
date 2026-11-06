/**
 * MediCare Mobile — Notification Context (Phase 3)
 *
 * Manages push notification lifecycle:
 * - Foreground notification handling
 * - Background notification response handling
 * - Notification tap → navigation
 * - Push token refresh detection
 *
 * This provider is mounted in the root layout, above the router,
 * so listeners are registered once and cleaned up properly.
 *
 * IMPORTANT: Does NOT schedule local notifications or alter MedicineLog state.
 * The server remains authoritative for all medication data.
 */

import React, { createContext, useContext, useEffect, useRef, useCallback, useState } from "react";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useAuth } from "./auth-context";
import {
  registerForPushNotifications,
  setupNotificationChannel,
  getExpoPushToken,
  registerTokenWithBackend,
  type PushRegistrationResult,
} from "../services/push-notification-service";

// ─── Foreground Notification Behavior ───
// Show banner + list entry + play sound, but don't set badge
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// ─── Context Type ───

interface NotificationContextType {
  /** Whether push notifications are set up and registered */
  isRegistered: boolean;
  /** Last registration error, if any */
  registrationError: string | null;
  /** The Expo push token (null if not registered) */
  pushToken: string | null;
  /** Manually trigger push registration (e.g. from settings) */
  registerPush: () => Promise<PushRegistrationResult>;
}

const NotificationContext = createContext<NotificationContextType>({
  isRegistered: false,
  registrationError: null,
  pushToken: null,
  registerPush: async () => ({ success: false }),
});

export function useNotifications(): NotificationContextType {
  return useContext(NotificationContext);
}

// ─── Provider ───

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  const [isRegistered, setIsRegistered] = useState(false);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [pushToken, setPushToken] = useState<string | null>(null);

  // Refs to prevent duplicate listener registration
  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);
  const tokenListener = useRef<Notifications.EventSubscription | null>(null);

  // ─── Register Push Notifications ───
  const registerPush = useCallback(async (): Promise<PushRegistrationResult> => {
    const result = await registerForPushNotifications();

    if (result.success && result.token) {
      setPushToken(result.token);
      setIsRegistered(true);
      setRegistrationError(null);
    } else {
      setRegistrationError(result.error || null);
    }

    return result;
  }, []);

  // ─── Auto-register when authenticated PATIENT logs in ───
  useEffect(() => {
    if (isAuthenticated && user?.role === "PATIENT") {
      // Set up channel first, then register
      setupNotificationChannel().then(() => {
        registerPush();
      });
    } else {
      // Not authenticated or not a patient — reset state
      setIsRegistered(false);
      setPushToken(null);
      setRegistrationError(null);
    }
  }, [isAuthenticated, user?.role, registerPush]);

  // ─── Notification Listeners ───
  useEffect(() => {
    // Foreground notification received
    notificationListener.current = Notifications.addNotificationReceivedListener(
      (_notification) => {
        // Notification received in foreground — the handler above controls display.
        // We don't need to take additional action here because the
        // user can see the notification banner and tap it.
        // Data refresh happens via the tap handler or manual pull-to-refresh.
      }
    );

    // Notification tapped (works for foreground, background, and cold start)
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        handleNotificationTap(response);
      }
    );

    // Push token refresh — re-register with backend if token changes
    tokenListener.current = Notifications.addPushTokenListener(async (newToken) => {
      if (newToken.data && isAuthenticated) {
        const registered = await registerTokenWithBackend(newToken.data);
        if (registered) {
          setPushToken(newToken.data);
        }
      }
    });

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
      if (tokenListener.current) {
        tokenListener.current.remove();
      }
    };
  }, [isAuthenticated]);

  // ─── Handle Cold Start (app opened via notification tap when closed) ───
  useEffect(() => {
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) {
        handleNotificationTap(response);
      }
    });
  }, []);

  // ─── Notification Tap Handler ───
  const handleNotificationTap = useCallback(
    (response: Notifications.NotificationResponse) => {
      const data = response.notification.request.content.data;

      // Don't navigate if user is not authenticated
      // The auth context will handle restoring the session
      // and the route protection will redirect accordingly
      if (!isAuthenticated) {
        return;
      }

      // Navigate to the Schedule tab (safe destination for all notification types)
      // The actual destination is "schedule" — we don't trust arbitrary routes from push data
      const screen = data?.screen;

      if (screen === "schedule") {
        router.push("/(tabs)/schedule");
      } else {
        // Default to schedule tab for all medication notifications
        router.push("/(tabs)/schedule");
      }
    },
    [isAuthenticated, router]
  );

  return (
    <NotificationContext.Provider
      value={{
        isRegistered,
        registrationError,
        pushToken,
        registerPush,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
