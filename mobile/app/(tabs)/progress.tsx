import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing, Radius } from "../../constants/spacing";
import { Card } from "../../components/Card";
import { SafeHeader } from "../../components/SafeHeader";

/**
 * Progress / Analytics Screen
 *
 * Phase 1: Shows mock adherence stats and a weekly summary.
 * Real analytics will be fetched in a future phase.
 */
export default function ProgressScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <SafeHeader title="Progress" />
      <ScrollView
        contentContainerStyle={{
          paddingBottom: insets.bottom + Spacing["3xl"],
          paddingHorizontal: Spacing["2xl"],
          paddingTop: Spacing.base,
        }}
      >
        {/* ── Overall Adherence ── */}
        <Card style={styles.adherenceCard}>
          <Text style={styles.adherenceLabel}>Overall Adherence (Demo Data)</Text>
          <View style={styles.percentRow}>
            <Text style={styles.percentValue}>87%</Text>
            <View style={styles.trendBadge}>
              <Ionicons
                name="trending-up"
                size={16}
                color={Colors.success[600]}
              />
              <Text style={styles.trendText}>+5% this week</Text>
            </View>
          </View>
          {/* Progress bar */}
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: "87%" }]} />
          </View>
          <Text style={styles.adherenceSubtext}>
            You're doing great! Keep it up.
          </Text>
        </Card>

        {/* ── Weekly Breakdown ── */}
        <Text style={styles.sectionTitle}>This Week (Demo)</Text>
        <View style={styles.weekRow}>
          {WEEKLY_DATA.map((day) => (
            <View key={day.label} style={styles.dayColumn}>
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: `${day.percent}%`,
                      backgroundColor:
                        day.percent >= 80
                          ? Colors.success[500]
                          : day.percent >= 50
                          ? Colors.warning[500]
                          : Colors.destructive[400],
                    },
                  ]}
                />
              </View>
              <Text style={styles.barLabel}>{day.label}</Text>
              <Text style={styles.barPercent}>{day.percent}%</Text>
            </View>
          ))}
        </View>

        {/* ── Stats Grid ── */}
        <Text style={styles.sectionTitle}>Summary (Demo)</Text>
        <View style={styles.statsGrid}>
          <StatCard
            icon="checkmark-circle"
            iconColor={Colors.success[500]}
            label="Taken"
            value="26"
            bgColor={Colors.success[50]}
          />
          <StatCard
            icon="close-circle"
            iconColor={Colors.destructive[500]}
            label="Missed"
            value="3"
            bgColor={Colors.destructive[50]}
          />
          <StatCard
            icon="remove-circle"
            iconColor={Colors.slate[400]}
            label="Skipped"
            value="1"
            bgColor={Colors.slate[100]}
          />
          <StatCard
            icon="medkit"
            iconColor={Colors.primary[500]}
            label="Total Doses"
            value="30"
            bgColor={Colors.primary[50]}
          />
        </View>

        {/* ── Streak ── */}
        <Card style={styles.streakCard}>
          <View style={styles.streakRow}>
            <View style={styles.streakIcon}>
              <Ionicons name="flame" size={28} color={Colors.warning[500]} />
            </View>
            <View>
              <Text style={styles.streakValue}>5 Day Streak 🔥</Text>
              <Text style={styles.streakLabel}>
                You haven't missed a dose in 5 days!
              </Text>
            </View>
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

// ── Stat Card ──

function StatCard({
  icon,
  iconColor,
  label,
  value,
  bgColor,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  label: string;
  value: string;
  bgColor: string;
}) {
  return (
    <View style={[styles.statCard, { backgroundColor: bgColor }]}>
      <Ionicons name={icon} size={24} color={iconColor} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ── Mock Data ──

const WEEKLY_DATA = [
  { label: "Mon", percent: 100 },
  { label: "Tue", percent: 80 },
  { label: "Wed", percent: 100 },
  { label: "Thu", percent: 60 },
  { label: "Fri", percent: 100 },
  { label: "Sat", percent: 80 },
  { label: "Sun", percent: 85 },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  // Adherence Card
  adherenceCard: {
    marginBottom: Spacing.xl,
    alignItems: "center",
  },
  adherenceLabel: {
    ...Typography.label,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  percentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.base,
  },
  percentValue: {
    fontSize: 48,
    fontWeight: "800",
    color: Colors.success[600],
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.success[50],
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
  },
  trendText: {
    ...Typography.caption,
    color: Colors.success[600],
    fontWeight: "700",
  },
  progressBarBg: {
    width: "100%",
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.slate[200],
    marginBottom: Spacing.md,
  },
  progressBarFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.success[500],
  },
  adherenceSubtext: {
    ...Typography.body,
    color: Colors.textSecondary,
  },

  // Section
  sectionTitle: {
    ...Typography.heading3,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },

  // Weekly
  weekRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  dayColumn: {
    flex: 1,
    alignItems: "center",
  },
  barContainer: {
    width: "100%",
    height: 80,
    borderRadius: Radius.sm,
    backgroundColor: Colors.slate[100],
    justifyContent: "flex-end",
    overflow: "hidden",
    marginBottom: Spacing.xs,
  },
  bar: {
    width: "100%",
    borderRadius: Radius.sm,
  },
  barLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: "600",
  },
  barPercent: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: "600",
    marginTop: 2,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  statCard: {
    width: "47%",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    borderRadius: Radius.lg,
  },
  statValue: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  statLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },

  // Streak
  streakCard: {
    borderLeftWidth: 4,
    borderLeftColor: Colors.warning[500],
  },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  streakIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.warning[50],
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  streakValue: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  streakLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
