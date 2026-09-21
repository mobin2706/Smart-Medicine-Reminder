import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";
import type { MedicineLogStatus } from "../types";

interface StatusBadgeProps {
  status: MedicineLogStatus;
}

const STATUS_CONFIG: Record<
  MedicineLogStatus,
  { label: string; bg: string; text: string }
> = {
  TAKEN: {
    label: "Taken",
    bg: Colors.success[100],
    text: Colors.success[700],
  },
  MISSED: {
    label: "Missed",
    bg: Colors.destructive[100],
    text: Colors.destructive[700],
  },
  PENDING: {
    label: "Pending",
    bg: Colors.warning[100],
    text: Colors.warning[700],
  },
  SNOOZED: {
    label: "Snoozed",
    bg: Colors.warning[100],
    text: Colors.warning[700],
  },
  SKIPPED: {
    label: "Skipped",
    bg: Colors.slate[100],
    text: Colors.slate[600],
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.text, { color: config.text }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    alignSelf: "flex-start",
  },
  text: {
    ...Typography.label,
    fontSize: 13,
  },
});
