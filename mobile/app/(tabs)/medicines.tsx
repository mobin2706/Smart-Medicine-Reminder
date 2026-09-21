import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing, Radius } from "../../constants/spacing";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { SafeHeader } from "../../components/SafeHeader";

/**
 * Medicines List Screen
 *
 * Phase 1: Shows mock medicine cards. CRUD will be added later.
 */
export default function MedicinesScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <SafeHeader title="My Medicines (Demo)" rightIcon="add-circle-outline" onRightPress={() => {}} />
      <ScrollView
        contentContainerStyle={{
          paddingBottom: insets.bottom + Spacing["3xl"],
          paddingHorizontal: Spacing["2xl"],
          paddingTop: Spacing.base,
        }}
      >
        {MOCK_MEDICINES.map((med) => (
          <Card key={med.id} style={styles.medicineCard}>
            <View style={styles.medicineRow}>
              <View style={[styles.typeIcon, { backgroundColor: med.iconBg }]}>
                <Ionicons name={med.icon} size={24} color={med.iconColor} />
              </View>
              <View style={styles.medicineInfo}>
                <Text style={styles.medicineName}>{med.name}</Text>
                <Text style={styles.medicineMeta}>
                  {med.type} • {med.dosage}
                </Text>
                <Text style={styles.medicineFreq}>{med.frequency}</Text>
              </View>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: med.active
                      ? Colors.success[500]
                      : Colors.slate[300],
                  },
                ]}
              />
            </View>
            {med.instructions && (
              <View style={styles.instructionsRow}>
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={Colors.textMuted}
                />
                <Text style={styles.instructionsText}>{med.instructions}</Text>
              </View>
            )}
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

// ── Mock Data ──

const MOCK_MEDICINES = [
  {
    id: "1",
    name: "Metformin 500mg",
    type: "Tablet",
    dosage: "1 tablet",
    frequency: "Twice daily",
    instructions: "Take after meals with water",
    active: true,
    icon: "tablet-portrait-outline" as const,
    iconBg: Colors.primary[50],
    iconColor: Colors.primary[600],
  },
  {
    id: "2",
    name: "Lisinopril 10mg",
    type: "Tablet",
    dosage: "1 tablet",
    frequency: "Once daily",
    instructions: "Take in the morning",
    active: true,
    icon: "tablet-portrait-outline" as const,
    iconBg: Colors.secondary[50],
    iconColor: Colors.secondary[600],
  },
  {
    id: "3",
    name: "Aspirin 81mg",
    type: "Tablet",
    dosage: "1 tablet",
    frequency: "Once daily",
    instructions: null,
    active: true,
    icon: "tablet-portrait-outline" as const,
    iconBg: Colors.warning[50],
    iconColor: Colors.warning[600],
  },
  {
    id: "4",
    name: "Vitamin D3",
    type: "Capsule",
    dosage: "1 capsule",
    frequency: "Once daily",
    instructions: "Take with lunch",
    active: true,
    icon: "ellipse-outline" as const,
    iconBg: Colors.success[50],
    iconColor: Colors.success[600],
  },
  {
    id: "5",
    name: "Atorvastatin 20mg",
    type: "Tablet",
    dosage: "1 tablet",
    frequency: "Once daily (evening)",
    instructions: "Take before bed",
    active: true,
    icon: "tablet-portrait-outline" as const,
    iconBg: Colors.destructive[50],
    iconColor: Colors.destructive[600],
  },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  medicineCard: {
    marginBottom: Spacing.md,
  },
  medicineRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  typeIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  medicineInfo: {
    flex: 1,
  },
  medicineName: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  medicineMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  medicineFreq: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  instructionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  instructionsText: {
    ...Typography.caption,
    color: Colors.textMuted,
    flex: 1,
  },
});
