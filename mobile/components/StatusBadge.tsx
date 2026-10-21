import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";
import type { MedicineLogStatus } from "../types";

interface StatusBadgeProps {
  status?: MedicineLogStatus;
  label?: string;
  variant?: "success" | "warning" | "destructive" | "neutral" | "info";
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

const VARIANT_CONFIG: Record<
  string,
  { bg: string; text: string }
> = {
  success: { bg: Colors.success[100], text: Colors.success[700] },
  warning: { bg: Colors.warning[100], text: Colors.warning[700] },
  destructive: { bg: Colors.destructive[100], text: Colors.destructive[700] },
  neutral: { bg: Colors.slate[100], text: Colors.slate[600] },
  info: { bg: Colors.primary[100], text: Colors.primary[700] },
};

export function StatusBadge({ status, label, variant = "neutral" }: StatusBadgeProps) {
  let badgeLabel: string = label || "";
  let bg: string = Colors.slate[100];
  let textColor: string = Colors.slate[600];

  if (status && STATUS_CONFIG[status]) {
    const config = STATUS_CONFIG[status];
    badgeLabel = config.label;
    bg = config.bg;
    textColor = config.text;
  } else if (variant && VARIANT_CONFIG[variant]) {
    bg = VARIANT_CONFIG[variant].bg;
    textColor = VARIANT_CONFIG[variant].text;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: textColor }]}>{badgeLabel}</Text>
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
