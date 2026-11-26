/**
 * MediCare Mobile — Notification Context (Phase 3 — Hardened)
 *
 * Manages push notification lifecycle:
 * - Notification permission onboarding (explain before requesting)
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
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import { useAuth } from "./auth-context";
import {
  registerForPushNotifications,
  setupNotificationChannel,
  getPermissionStatus,
  registerTokenWithBackend,
  type PushRegistrationResult,
} from "../services/push-notification-service";
import { NotificationOnboarding } from "../components/NotificationOnboarding";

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

// ─── Storage Key ───

const DECLINED_ONBOARDING_KEY = "medicare_notification_onboarding_declined";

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
  /** Whether the onboarding modal should be displayed */
  showOnboarding: boolean;
  /** User accepted — request real permission and register */
  enableNotifications: () => void;
  /** User declined — hide modal, persist preference */
  dismissOnboarding: () => void;
}

const NotificationContext = createContext<NotificationContextType>({
  isRegistered: false,
  registrationError: null,
  pushToken: null,
  registerPush: async () => ({ success: false }),
  showOnboarding: false,
  enableNotifications: () => {},
  dismissOnboarding: () => {},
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
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [hasDeclinedOnboarding, setHasDeclinedOnboarding] = useState(false);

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
      // Do NOT show as registered if it failed
      setIsRegistered(false);
    }

    return result;
  }, []);

  // ─── Onboarding Handlers ───

  const enableNotifications = useCallback(() => {
    setShowOnboarding(false);
    // Now actually request permission and register
    setupNotificationChannel().then(() => {
      registerPush();
    });
  }, [registerPush]);

  const dismissOnboarding = useCallback(() => {
    setShowOnboarding(false);
    setHasDeclinedOnboarding(true);
    // Persist the decline so we don't re-ask on next login
    SecureStore.setItemAsync(DECLINED_ONBOARDING_KEY, "true").catch(() => {
      // Best effort persistence
    });
  }, []);

  // ─── Determine whether to show onboarding on PATIENT login ───
  useEffect(() => {
    if (!isAuthenticated || user?.role !== "PATIENT") {
      // Not authenticated or not a patient — reset state
      setIsRegistered(false);
      setPushToken(null);
      setRegistrationError(null);
      setShowOnboarding(false);
      return;
    }

    // Set up notification channel unconditionally (needed for displaying incoming pushes)
    setupNotificationChannel();

    // Check if permission is already granted or if user previously declined onboarding
    async function checkPermissionState() {
      try {
        const currentStatus = await getPermissionStatus();

        if (currentStatus === "granted") {
          // Permission already granted — silently register without showing onboarding
          registerPush();
          return;
        }

        // Check if user previously declined the onboarding prompt
        const declined = await SecureStore.getItemAsync(DECLINED_ONBOARDING_KEY);

        if (declined === "true") {
          setHasDeclinedOnboarding(true);
          // Don't show modal or request permission — respect their choice
          return;
        }

        // Permission not granted and user hasn't declined onboarding — show the modal
        setShowOnboarding(true);
      } catch {
        // If we can't determine status, don't block the user
      }
    }

    checkPermissionState();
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
        showOnboarding,
        enableNotifications,
        dismissOnboarding,
      }}
    >
      {children}
      <NotificationOnboarding
        visible={showOnboarding}
        onEnable={enableNotifications}
        onDismiss={dismissOnboarding}
      />
    </NotificationContext.Provider>
  );
}
