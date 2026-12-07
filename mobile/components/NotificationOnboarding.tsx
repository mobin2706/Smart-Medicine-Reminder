/**
 * MediCare Mobile — Notification Onboarding Modal
 *
 * A bottom-sheet style modal shown BEFORE the native permission dialog.
 * Explains what notifications are used for and gives the user a clear
 * opt-in / opt-out choice, plus Android Settings guidance if permission
 * is denied.
 */

import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../constants/colors";
import { Typography } from "../constants/typography";
import { Spacing, Radius, Shadow } from "../constants/spacing";

// ─── Props ───

interface NotificationOnboardingProps {
  visible: boolean;
  mode?: "prompt" | "denied";
  onEnable: () => void;
  onDismiss: () => void;
  onOpenSettings?: () => void;
}

// ─── Component ───

export function NotificationOnboarding({
  visible,
  mode = "prompt",
  onEnable,
  onDismiss,
  onOpenSettings,
}: NotificationOnboardingProps) {
  const isDenied = mode === "denied";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Icon */}
          <View
            style={[
              styles.iconContainer,
              isDenied && styles.iconContainerWarning,
            ]}
          >
            <Ionicons
              name={isDenied ? "settings-outline" : "notifications-outline"}
              size={40}
              color={isDenied ? Colors.warning[600] : Colors.primary[600]}
            />
          </View>

          {/* Title */}
          <Text style={styles.title}>
            {isDenied
              ? "Notifications Are Turned Off"
              : "Stay on Track with Reminders"}
          </Text>

          {/* Body */}
          <Text style={styles.body}>
            {isDenied
              ? "Medicine reminders require notification permission. To enable them later, open Android Settings → Apps → MediCare → Notifications and turn on notifications."
              : "MediCare can send you timely reminders for your medicines and alert you about missed doses. Enable notifications to never miss a dose."}
          </Text>

          {/* Primary button */}
          {isDenied ? (
            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.85}
              onPress={onOpenSettings || onDismiss}
              accessibilityRole="button"
              accessibilityLabel="Open Android Settings"
            >
              <Ionicons
                name="open-outline"
                size={20}
                color={Colors.white}
                style={styles.buttonIcon}
              />
              <Text style={styles.primaryButtonText}>Open Android Settings</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.85}
              onPress={onEnable}
              accessibilityRole="button"
              accessibilityLabel="Enable notifications"
            >
              <Ionicons
                name="notifications"
                size={20}
                color={Colors.white}
                style={styles.buttonIcon}
              />
              <Text style={styles.primaryButtonText}>Enable Notifications</Text>
            </TouchableOpacity>
          )}

          {/* Secondary button */}
          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.7}
            onPress={onDismiss}
            accessibilityRole="button"
            accessibilityLabel={isDenied ? "Continue without notifications" : "Not now"}
          >
            <Text style={styles.secondaryButtonText}>
              {isDenied ? "Continue Without Notifications" : "Not Now"}
            </Text>
          </TouchableOpacity>

          {/* Footer hint */}
          <Text style={styles.hint}>
            {isDenied
              ? "You can still view your schedule and log medicines inside the app."
              : "You can always enable notifications later in Android Settings."}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

// ─── Styles ───

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius["2xl"],
    borderTopRightRadius: Radius["2xl"],
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing["2xl"],
    paddingBottom: Spacing["3xl"],
    alignItems: "center",
    width: SCREEN_WIDTH,
    ...Shadow.lg,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  iconContainerWarning: {
    backgroundColor: Colors.warning[50],
  },
  title: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  body: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.sm,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary[600],
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    width: "100%",
    minHeight: 48,
    marginBottom: Spacing.md,
  },
  buttonIcon: {
    marginRight: Spacing.sm,
  },
  primaryButtonText: {
    ...Typography.bodyBold,
    color: Colors.white,
  },
  secondaryButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    width: "100%",
    minHeight: 48,
    marginBottom: Spacing.base,
  },
  secondaryButtonText: {
    ...Typography.bodyBold,
    color: Colors.textSecondary,
  },
  hint: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: "center",
  },
});
