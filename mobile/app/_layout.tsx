import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "../context/auth-context";

/**
 * MediCare Mobile — Root Layout
 *
 * Wraps the entire app in AuthProvider for session management
 * and role-based route protection.
 */
export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(caregiver)" />
        <Stack.Screen name="medicine" />
      </Stack>
    </AuthProvider>
  );
}
