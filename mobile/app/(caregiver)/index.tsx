import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing, Radius } from "../../constants/spacing";
import { Card } from "../../components/Card";

/**
 * Caregiver Home Screen — Placeholder
 *
 * Phase 1: UI foundation only.
 * Real patient monitoring will be added in Mobile Phase 4.
 */
export default function CaregiverHomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + Spacing["2xl"],
          paddingBottom: insets.bottom + Spacing.xl,
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <Ionicons name="people" size={36} color={Colors.secondary[600]} />
        </View>
        <Text style={styles.title}>MediCare Caregiver</Text>
        <Text style={styles.subtitle}>
          Monitor connected family members{"\n"}and medication adherence.
        </Text>
      </View>

      {/* Demo Notice */}
      <View style={styles.demoBanner}>
        <Ionicons
          name="information-circle"
          size={20}
          color={Colors.primary[600]}
        />
        <Text style={styles.demoText}>
          Demo — Caregiver features will be available in a future update.
        </Text>
      </View>

      {/* Placeholder Stats */}
      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <Text style={styles.statValue}>—</Text>
          <Text style={styles.statLabel}>Patients</Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statValue}>—</Text>
          <Text style={styles.statLabel}>Alerts</Text>
        </Card>
      </View>

      {/* Action Card */}
      <Card style={styles.actionCard}>
        <Ionicons
          name="link-outline"
          size={28}
          color={Colors.secondary[500]}
        />
        <Text style={styles.actionTitle}>Connect to a Patient</Text>
        <Text style={styles.actionSubtitle}>
          Use an invitation code to link with a family member's MediCare
          account.
        </Text>
      </Card>

      {/* Back to Welcome */}
      <Text
        style={styles.backLink}
        onPress={() => router.replace("/")}
        accessible
        accessibilityRole="link"
        accessibilityLabel="Back to welcome screen"
      >
        ← Back to Welcome
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing["2xl"],
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.secondary[50],
    borderWidth: 2,
    borderColor: Colors.secondary[200],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.base,
  },
  title: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 24,
  },
  demoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.primary[50],
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.xl,
  },
  demoText: {
    ...Typography.caption,
    color: Colors.primary[700],
    flex: 1,
    fontWeight: "600",
  },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.lg,
  },
  statValue: {
    ...Typography.heading1,
    color: Colors.textMuted,
  },
  statLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  actionCard: {
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  actionTitle: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  actionSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  backLink: {
    ...Typography.label,
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: Spacing.sm,
  },
});
