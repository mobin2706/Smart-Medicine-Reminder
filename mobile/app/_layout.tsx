import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "../context/auth-context";
import { NotificationProvider } from "../context/notification-context";

/**
 * MediCare Mobile — Root Layout
 *
 * Wraps the entire app in:
 * - AuthProvider: session management and role-based route protection
 * - NotificationProvider: push notification lifecycle and tap handling
 *
 * NotificationProvider must be inside AuthProvider because it depends
 * on the auth state to register push tokens and handle navigation.
 */
export default function RootLayout() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(caregiver)" />
          <Stack.Screen name="medicine" />
          <Stack.Screen name="notifications" />
        </Stack>
      </NotificationProvider>
    </AuthProvider>
  );
}
