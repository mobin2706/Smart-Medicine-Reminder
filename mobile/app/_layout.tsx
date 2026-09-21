import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

/**
 * MediCare Mobile — Root Layout
 *
 * Configures the root navigation stack:
 *   • index (Welcome) — no header
 *   • login / signup — no header (custom UI)
 *   • (tabs) — Patient tab navigation
 *   • (caregiver) — Caregiver tab navigation
 *
 * Phase 1: No auth context. No real session management.
 * Role-based routing is demo/placeholder only — the user
 * manually picks a role from the welcome or signup screen.
 */
export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          contentStyle: { backgroundColor: "#f8fafc" },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(caregiver)" />
      </Stack>
    </>
  );
}

