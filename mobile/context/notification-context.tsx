/**
 * MediCare Mobile — Notification Context (Phase 3 — Hardened)
 *
 * Manages push notification lifecycle:
 * - Notification permission onboarding (explain benefits before requesting)
 * - Foreground notification handling
 * - Background notification response handling
 * - Notification tap → navigation
 * - Push token refresh detection
 * - Android Settings guidance when permission is denied
 *
 * This provider is mounted in the root layout, above the router,
 * so listeners are registered once and cleaned up properly.
 *
 * IMPORTANT: Does NOT schedule local notifications or alter MedicineLog state.
 * The server remains authoritative for all medication data.
 */

import React, { createContext, useContext, useEffect, useRef, useCallback, useState } from "react";
import { Linking } from "react-native";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import { useAuth } from "./auth-context";
import {
  registerForPushNotifications,
  setupNotificationChannel,
  getPermissionDetails,
  registerTokenWithBackend,
  type PushPermissionStatus,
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

const DECLINED_ONBOARDING_PREFIX = "medicare_notification_onboarding_declined";

function getDeclinedKey(userId: string): string {
  return `${DECLINED_ONBOARDING_PREFIX}_${userId}`;
}

// ─── Context Type ───

interface NotificationContextType {
  /** Whether push notifications are set up and registered with backend */
  isRegistered: boolean;
  /** Current OS permission status */
  permissionStatus: PushPermissionStatus | null;
  /** Whether the OS allows prompting again */
  canAskAgain: boolean;
  /** Last registration error, if any */
  registrationError: string | null;
  /** The Expo push token (null if not registered) */
  pushToken: string | null;
  /** Manually trigger push registration (e.g. from settings) */
  registerPush: () => Promise<PushRegistrationResult>;
  /** Open OS app settings so user can enable notifications */
  openNotificationSettings: () => Promise<void>;
  /** Whether the onboarding modal should be displayed */
  showOnboarding: boolean;
  /** User accepted — request real permission and register */
  enableNotifications: () => Promise<void>;
  /** User declined — hide modal, persist preference */
  dismissOnboarding: () => void;
}

const NotificationContext = createContext<NotificationContextType>({
  isRegistered: false,
  permissionStatus: null,
  canAskAgain: true,
  registrationError: null,
  pushToken: null,
  registerPush: async () => ({ success: false }),
  openNotificationSettings: async () => {},
  showOnboarding: false,
  enableNotifications: async () => {},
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
  const [permissionStatus, setPermissionStatus] = useState<PushPermissionStatus | null>(null);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingMode, setOnboardingMode] = useState<"prompt" | "denied">("prompt");

  // Refs to prevent duplicate listener registration
  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);
  const tokenListener = useRef<Notifications.EventSubscription | null>(null);

  // ─── Register Push Notifications ───
  const registerPush = useCallback(async (): Promise<PushRegistrationResult> => {
    const result = await registerForPushNotifications();

    if (result.permissionStatus) {
      setPermissionStatus(result.permissionStatus);
    }

    if (result.success && result.token) {
      setPushToken(result.token);
      setIsRegistered(true);
      setRegistrationError(null);
    } else {
      // Never show notifications as enabled unless registration actually succeeded
      setIsRegistered(false);
      setPushToken(null);
      setRegistrationError(result.error || null);
    }

    try {
      const details = await getPermissionDetails();
      setPermissionStatus(details.status);
      setCanAskAgain(details.canAskAgain);
    } catch {
      // Best effort
    }

    return result;
  }, []);

  // ─── Onboarding Handlers ───

  const persistDeclinedForCurrentUser = useCallback(() => {
    if (!user?.id) return;
    SecureStore.setItemAsync(getDeclinedKey(user.id), "true").catch(() => {
      // Best effort persistence
    });
  }, [user?.id]);

  const enableNotifications = useCallback(async () => {
    await setupNotificationChannel();
    const result = await registerPush();

    if (result.permissionStatus === "denied") {
      // Avoid repeatedly asking on future logins; show Settings guidance instead
      persistDeclinedForCurrentUser();
      setOnboardingMode("denied");
      setShowOnboarding(true);
      return;
    }

    setShowOnboarding(false);
  }, [registerPush, persistDeclinedForCurrentUser]);

  const dismissOnboarding = useCallback(() => {
    setShowOnboarding(false);
    persistDeclinedForCurrentUser();
  }, [persistDeclinedForCurrentUser]);

  const openNotificationSettings = useCallback(async () => {
    setShowOnboarding(false);
    try {
      await Linking.openSettings();
    } catch {
      // Best effort
    }
  }, []);

  // ─── Determine whether to show onboarding on PATIENT login ───
  useEffect(() => {
    if (!isAuthenticated || !user || user.role !== "PATIENT") {
      setIsRegistered(false);
      setPushToken(null);
      setRegistrationError(null);
      setShowOnboarding(false);
      setOnboardingMode("prompt");
      return;
    }

    let cancelled = false;

    // Set up notification channel unconditionally (needed for displaying incoming pushes)
    setupNotificationChannel();

    async function checkPermissionState() {
      try {
        const details = await getPermissionDetails();
        if (cancelled) return;

        setPermissionStatus(details.status);
        setCanAskAgain(details.canAskAgain);

        if (details.status === "granted") {
          // Permission already granted — register silently without showing onboarding
          await registerPush();
          return;
        }

        // If OS permanently denied permission or user already declined onboarding,
        // do NOT repeatedly prompt them.
        if (details.status === "denied" && !details.canAskAgain) {
          setIsRegistered(false);
          return;
        }

        const declined = await SecureStore.getItemAsync(getDeclinedKey(user!.id));
        if (cancelled) return;

        if (declined === "true") {
          setIsRegistered(false);
          return;
        }

        // Permission not granted and user hasn't declined — explain benefits first
        setOnboardingMode("prompt");
        setShowOnboarding(true);
      } catch {
        // Don't block the user if permission check fails
      }
    }

    checkPermissionState();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.id, user?.role, registerPush]);

  // ─── Notification Listeners ───
  useEffect(() => {
    // Foreground notification received
    notificationListener.current = Notifications.addNotificationReceivedListener(
      (_notification) => {
        // Foreground display handled by setNotificationHandler above.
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
      if (newToken.data && isAuthenticated && user?.role === "PATIENT") {
        const registered = await registerTokenWithBackend(newToken.data);
        if (registered) {
          setPushToken(newToken.data);
          setIsRegistered(true);
          setRegistrationError(null);
        } else {
          setIsRegistered(false);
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
  }, [isAuthenticated, user?.role]);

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

      if (!isAuthenticated) {
        return;
      }

      const screen = data?.screen;

      if (screen === "schedule") {
        router.push("/(tabs)/schedule");
      } else {
        router.push("/(tabs)/schedule");
      }
    },
    [isAuthenticated, router]
  );

  return (
    <NotificationContext.Provider
      value={{
        isRegistered,
        permissionStatus,
        canAskAgain,
        registrationError,
        pushToken,
        registerPush,
        openNotificationSettings,
        showOnboarding,
        enableNotifications,
        dismissOnboarding,
      }}
    >
      {children}
      <NotificationOnboarding
        visible={showOnboarding}
        mode={onboardingMode}
        onEnable={enableNotifications}
        onDismiss={dismissOnboarding}
        onOpenSettings={openNotificationSettings}
      />
    </NotificationContext.Provider>
  );
}
