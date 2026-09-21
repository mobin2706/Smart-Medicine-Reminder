import React, { useState } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing, Radius } from "../../constants/spacing";
import { Card } from "../../components/Card";
import { StatusBadge } from "../../components/StatusBadge";
import { SafeHeader } from "../../components/SafeHeader";
import type { MedicineLogStatus } from "../../types";

/**
 * Schedule Screen
 *
 * Phase 1: Shows mock day-view schedule grouped by time slots.
 */
export default function ScheduleScreen() {
  const insets = useSafeAreaInsets();
  const [selectedDay, setSelectedDay] = useState(3); // "Today"

  return (
    <View style={styles.container}>
      <SafeHeader title="Schedule (Demo)" />

      {/* ── Day Selector ── */}
      <View style={styles.daySelector}>
        {DAYS.map((day, index) => (
          <TouchableOpacity
            key={day.label}
            onPress={() => setSelectedDay(index)}
            style={[
              styles.dayPill,
              selectedDay === index && styles.dayPillSelected,
            ]}
            accessible
            accessibilityRole="tab"
            accessibilityState={{ selected: selectedDay === index }}
          >
            <Text
              style={[
                styles.dayLabel,
                selectedDay === index && styles.dayLabelSelected,
              ]}
            >
              {day.label}
            </Text>
            <Text
              style={[
                styles.dayDate,
                selectedDay === index && styles.dayDateSelected,
              ]}
            >
              {day.date}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Schedule List ── */}
      <ScrollView
        contentContainerStyle={{
          paddingBottom: insets.bottom + Spacing["3xl"],
          paddingHorizontal: Spacing["2xl"],
        }}
      >
        {TIME_SLOTS.map((slot) => (
          <View key={slot.time}>
            <View style={styles.timeSlotHeader}>
              <View style={styles.timelineDot} />
              <Text style={styles.timeSlotLabel}>{slot.time}</Text>
              <View style={styles.timelineLine} />
            </View>
            {slot.medicines.map((med) => (
              <Card key={med.id} style={styles.scheduleCard}>
                <View style={styles.scheduleRow}>
                  <View
                    style={[styles.medIcon, { backgroundColor: med.iconBg }]}
                  >
                    <Ionicons
                      name="medical-outline"
                      size={20}
                      color={med.iconColor}
                    />
                  </View>
                  <View style={styles.medInfo}>
                    <Text style={styles.medName}>{med.name}</Text>
                    <Text style={styles.medDosage}>{med.dosage}</Text>
                  </View>
                  <StatusBadge status={med.status} />
                </View>
              </Card>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

// ── Mock Data ──

const DAYS = [
  { label: "Mon", date: "18" },
  { label: "Tue", date: "19" },
  { label: "Wed", date: "20" },
  { label: "Today", date: "21" },
  { label: "Fri", date: "22" },
  { label: "Sat", date: "23" },
  { label: "Sun", date: "24" },
];

const TIME_SLOTS: {
  time: string;
  medicines: {
    id: string;
    name: string;
    dosage: string;
    status: MedicineLogStatus;
    iconBg: string;
    iconColor: string;
  }[];
}[] = [
  {
    time: "7:00 AM",
    medicines: [
      {
        id: "1",
        name: "Lisinopril 10mg",
        dosage: "1 Tablet",
        status: "TAKEN",
        iconBg: Colors.success[50],
        iconColor: Colors.success[600],
      },
      {
        id: "2",
        name: "Aspirin 81mg",
        dosage: "1 Tablet",
        status: "TAKEN",
        iconBg: Colors.success[50],
        iconColor: Colors.success[600],
      },
    ],
  },
  {
    time: "8:30 AM",
    medicines: [
      {
        id: "3",
        name: "Metformin 500mg",
        dosage: "1 Tablet",
        status: "PENDING",
        iconBg: Colors.warning[50],
        iconColor: Colors.warning[600],
      },
    ],
  },
  {
    time: "1:00 PM",
    medicines: [
      {
        id: "4",
        name: "Vitamin D3",
        dosage: "1 Capsule",
        status: "PENDING",
        iconBg: Colors.primary[50],
        iconColor: Colors.primary[600],
      },
      {
        id: "5",
        name: "Metformin 500mg",
        dosage: "1 Tablet",
        status: "PENDING",
        iconBg: Colors.warning[50],
        iconColor: Colors.warning[600],
      },
    ],
  },
  {
    time: "9:00 PM",
    medicines: [
      {
        id: "6",
        name: "Atorvastatin 20mg",
        dosage: "1 Tablet",
        status: "PENDING",
        iconBg: Colors.slate[100],
        iconColor: Colors.slate[600],
      },
    ],
  },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  daySelector: {
    flexDirection: "row",
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    gap: Spacing.xs,
  },
  dayPill: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
  },
  dayPillSelected: {
    backgroundColor: Colors.primary[600],
  },
  dayLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontWeight: "600",
  },
  dayLabelSelected: {
    color: Colors.white,
  },
  dayDate: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  dayDateSelected: {
    color: Colors.white,
  },

  // Timeline
  timeSlotHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary[600],
    marginRight: Spacing.sm,
  },
  timeSlotLabel: {
    ...Typography.label,
    color: Colors.primary[600],
    marginRight: Spacing.md,
  },
  timelineLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },

  // Cards
  scheduleCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.base,
  },
  scheduleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  medIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  medInfo: {
    flex: 1,
  },
  medName: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  medDosage: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
