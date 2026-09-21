import React from "react";
import { View, StyleSheet } from "react-native";
import { SafeHeader } from "../../components/SafeHeader";
import { EmptyState } from "../../components/EmptyState";
import { Colors } from "../../constants/colors";

/**
 * Caregiver Patients Screen — Placeholder
 *
 * Phase 1: UI foundation only.
 * Real patient list + adherence monitoring will be added in Mobile Phase 4.
 */
export default function CaregiverPatientsScreen() {
  return (
    <View style={styles.container}>
      <SafeHeader title="Patients" />
      <EmptyState
        icon="people-outline"
        title="No Patients Connected"
        message="Your connected patients will appear here. Use an invitation code to link with a family member's MediCare account."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
