import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../constants/colors";
import { Typography } from "../constants/typography";
import { Spacing } from "../constants/spacing";
import { PrimaryButton } from "../components/PrimaryButton";
import { SecondaryButton } from "../components/SecondaryButton";

/**
 * Welcome / Landing Screen
 *
 * The first screen users see. Provides Login and Get Started
 * CTAs. Phase 1 — Get Started navigates directly to tabs
 * (no real auth check).
 */
export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* ── Hero Section ── */}
      <View style={styles.hero}>
        <View style={styles.iconWrapper}>
          <View style={styles.iconCircle}>
            <Ionicons name="medical" size={48} color={Colors.primary[600]} />
          </View>
          <View style={styles.iconPulse} />
        </View>

        <Text style={styles.brand}>MediCare</Text>
        <Text style={styles.tagline}>
          Your smart medicine companion
        </Text>
      </View>

      {/* ── Features ── */}
      <View style={styles.features}>
        <FeatureRow
          icon="notifications-outline"
          title="Smart Reminders"
          subtitle="Never miss a dose again"
        />
        <FeatureRow
          icon="bar-chart-outline"
          title="Track Progress"
          subtitle="Monitor your adherence"
        />
        <FeatureRow
          icon="people-outline"
          title="Caregiver Support"
          subtitle="Stay connected with family"
        />
      </View>

      {/* ── Actions ── */}
      <View style={[styles.actions, { paddingBottom: insets.bottom + Spacing.xl }]}>
        <PrimaryButton
          title="Log In"
          onPress={() => router.push("/login")}
          style={styles.loginButton}
          accessibilityLabel="Log in to your account"
        />
        <SecondaryButton
          title="Create Account"
          onPress={() => router.push("/signup")}
          style={styles.signupButton}
          accessibilityLabel="Create a new account"
        />

        {/* Phase 1: Demo navigation — no real auth */}
        <View style={styles.demoSection}>
          <Text style={styles.demoLabel}>Demo Mode</Text>
          <View style={styles.demoRow}>
            <Text
              style={styles.demoLink}
              onPress={() => router.replace("/(tabs)")}
              accessible
              accessibilityRole="link"
              accessibilityLabel="Browse as demo patient"
            >
              Patient Demo →
            </Text>
            <Text style={styles.demoDivider}>|</Text>
            <Text
              style={styles.demoLink}
              onPress={() => router.replace("/(caregiver)")}
              accessible
              accessibilityRole="link"
              accessibilityLabel="Browse as demo caregiver"
            >
              Caregiver Demo →
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// ── Feature Row ──

function FeatureRow({
  icon,
  title,
  subtitle,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.featureRow}>
      <View style={styles.featureIcon}>
        <Ionicons name={icon} size={24} color={Colors.primary[500]} />
      </View>
      <View style={styles.featureText}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  hero: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  iconWrapper: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.primary[50],
    borderWidth: 2,
    borderColor: Colors.primary[200],
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  iconPulse: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.primary[50],
    opacity: 0.4,
  },
  brand: {
    ...Typography.heading1,
    color: Colors.primary[600],
    marginBottom: Spacing.sm,
  },
  tagline: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  features: {
    paddingHorizontal: Spacing["2xl"],
    gap: Spacing.base,
    marginBottom: Spacing["2xl"],
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.base,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  featureSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  actions: {
    paddingHorizontal: Spacing["2xl"],
    gap: Spacing.md,
  },
  loginButton: {
    width: "100%",
  },
  signupButton: {
    width: "100%",
  },
  demoSection: {
    alignItems: "center",
    marginTop: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  demoLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  demoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  demoLink: {
    ...Typography.label,
    color: Colors.primary[600],
    paddingVertical: Spacing.xs,
  },
  demoDivider: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
});
