import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing, Radius, Shadow } from "../../constants/spacing";
import { Card } from "../../components/Card";
import { StatusBadge } from "../../components/StatusBadge";

/**
 * Patient Home / Dashboard
 *
 * Phase 1: Shows mock data cards to demonstrate the UI.
 * Real data will be fetched in a future phase.
 */
export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: insets.top + Spacing.base,
        paddingBottom: insets.bottom + Spacing["3xl"],
      }}
    >
      {/* ── Greeting ── */}
      <View style={styles.greeting}>
        <View>
          <Text style={styles.greetingLabel}>Good Morning 👋 (Demo)</Text>
          <Text style={styles.greetingName}>John Demo</Text>
        </View>
        <View style={styles.avatarCircle}>
          <Ionicons name="person" size={24} color={Colors.primary[600]} />
        </View>
      </View>

      {/* ── Today's Summary ── */}
      <View style={styles.summaryRow}>
        <SummaryCard
          icon="checkmark-circle"
          iconColor={Colors.success[500]}
          label="Taken"
          value="3"
          bgColor={Colors.success[50]}
        />
        <SummaryCard
          icon="time"
          iconColor={Colors.warning[500]}
          label="Pending"
          value="2"
          bgColor={Colors.warning[50]}
        />
        <SummaryCard
          icon="close-circle"
          iconColor={Colors.destructive[500]}
          label="Missed"
          value="0"
          bgColor={Colors.destructive[50]}
        />
      </View>

      {/* ── Next Medicine ── */}
      <Text style={styles.sectionTitle}>Up Next (Demo)</Text>
      <Card style={styles.nextMedicineCard}>
        <View style={styles.nextMedicineRow}>
          <View style={styles.medicineIconWrap}>
            <Ionicons name="medical" size={28} color={Colors.primary[600]} />
          </View>
          <View style={styles.nextMedicineInfo}>
            <Text style={styles.medicineName}>Metformin 500mg</Text>
            <Text style={styles.medicineDetail}>1 Tablet • After breakfast</Text>
            <View style={styles.timeRow}>
              <Ionicons
                name="time-outline"
                size={16}
                color={Colors.textMuted}
              />
              <Text style={styles.timeText}>8:30 AM — in 45 minutes</Text>
            </View>
          </View>
          <StatusBadge status="PENDING" />
        </View>
      </Card>

      {/* ── Today's Schedule Preview ── */}
      <Text style={styles.sectionTitle}>Today's Schedule (Demo)</Text>
      {MOCK_SCHEDULE.map((item) => (
        <Card key={item.id} style={styles.scheduleCard}>
          <View style={styles.scheduleRow}>
            <View style={[styles.timePill, { backgroundColor: item.bgColor }]}>
              <Text
                style={[styles.timePillText, { color: item.textColor }]}
              >
                {item.time}
              </Text>
            </View>
            <View style={styles.scheduleInfo}>
              <Text style={styles.scheduleMedicine}>{item.name}</Text>
              <Text style={styles.scheduleDosage}>{item.dosage}</Text>
            </View>
            <StatusBadge status={item.status} />
          </View>
        </Card>
      ))}

      {/* ── Quick Actions ── */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.quickActionsRow}>
        <QuickAction
          icon="add-circle-outline"
          label="Add Medicine"
          color={Colors.primary[600]}
          bgColor={Colors.primary[50]}
        />
        <QuickAction
          icon="people-outline"
          label="Caregiver"
          color={Colors.secondary[600]}
          bgColor={Colors.secondary[50]}
        />
        <QuickAction
          icon="notifications-outline"
          label="Reminders"
          color={Colors.warning[600]}
          bgColor={Colors.warning[50]}
        />
        <QuickAction
          icon="chatbubbles-outline"
          label="Assistant"
          color={Colors.success[600]}
          bgColor={Colors.success[50]}
        />
      </View>
    </ScrollView>
  );
}

// ── Summary Card ──

function SummaryCard({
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
    <View style={[styles.summaryCard, { backgroundColor: bgColor }]}>
      <Ionicons name={icon} size={24} color={iconColor} />
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

// ── Quick Action ──

function QuickAction({
  icon,
  label,
  color,
  bgColor,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  bgColor: string;
}) {
  return (
    <View style={styles.quickAction}>
      <View style={[styles.quickActionIcon, { backgroundColor: bgColor }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </View>
  );
}

// ── Mock Data ──

import type { MedicineLogStatus } from "../../types";

const MOCK_SCHEDULE: {
  id: string;
  time: string;
  name: string;
  dosage: string;
  status: MedicineLogStatus;
  bgColor: string;
  textColor: string;
}[] = [
  {
    id: "1",
    time: "7:00 AM",
    name: "Lisinopril 10mg",
    dosage: "1 Tablet",
    status: "TAKEN",
    bgColor: Colors.success[100],
    textColor: Colors.success[700],
  },
  {
    id: "2",
    time: "7:00 AM",
    name: "Aspirin 81mg",
    dosage: "1 Tablet",
    status: "TAKEN",
    bgColor: Colors.success[100],
    textColor: Colors.success[700],
  },
  {
    id: "3",
    time: "8:30 AM",
    name: "Metformin 500mg",
    dosage: "1 Tablet",
    status: "PENDING",
    bgColor: Colors.warning[100],
    textColor: Colors.warning[700],
  },
  {
    id: "4",
    time: "1:00 PM",
    name: "Vitamin D3",
    dosage: "1 Capsule",
    status: "PENDING",
    bgColor: Colors.warning[100],
    textColor: Colors.warning[700],
  },
  {
    id: "5",
    time: "9:00 PM",
    name: "Atorvastatin 20mg",
    dosage: "1 Tablet",
    status: "PENDING",
    bgColor: Colors.slate[100],
    textColor: Colors.slate[600],
  },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  greeting: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing["2xl"],
    marginBottom: Spacing.xl,
  },
  greetingLabel: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  greetingName: {
    ...Typography.heading2,
    color: Colors.textPrimary,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary[50],
    borderWidth: 2,
    borderColor: Colors.primary[200],
    alignItems: "center",
    justifyContent: "center",
  },

  // Summary
  summaryRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing["2xl"],
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  summaryCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.base,
    borderRadius: Radius.lg,
  },
  summaryValue: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  summaryLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },

  // Section
  sectionTitle: {
    ...Typography.heading3,
    color: Colors.textPrimary,
    paddingHorizontal: Spacing["2xl"],
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },

  // Next Medicine
  nextMedicineCard: {
    marginHorizontal: Spacing["2xl"],
    marginBottom: Spacing.xl,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary[600],
  },
  nextMedicineRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  medicineIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primary[50],
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  nextMedicineInfo: {
    flex: 1,
  },
  medicineName: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  medicineDetail: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  timeText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },

  // Schedule
  scheduleCard: {
    marginHorizontal: Spacing["2xl"],
    marginBottom: Spacing.md,
    padding: Spacing.base,
  },
  scheduleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  timePill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.sm,
    marginRight: Spacing.md,
    minWidth: 72,
    alignItems: "center",
  },
  timePillText: {
    fontSize: 13,
    fontWeight: "700",
  },
  scheduleInfo: {
    flex: 1,
  },
  scheduleMedicine: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  scheduleDosage: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  // Quick Actions
  quickActionsRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing["2xl"],
    gap: Spacing.md,
    marginBottom: Spacing.base,
  },
  quickAction: {
    flex: 1,
    alignItems: "center",
    gap: Spacing.sm,
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: "600",
    textAlign: "center",
  },
});
