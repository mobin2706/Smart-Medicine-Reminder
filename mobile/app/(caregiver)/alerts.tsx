import React from "react";
import { View, StyleSheet } from "react-native";
import { SafeHeader } from "../../components/SafeHeader";
import { EmptyState } from "../../components/EmptyState";
import { Colors } from "../../constants/colors";

/**
 * Caregiver Alerts Screen — Placeholder
 *
 * Phase 1: UI foundation only.
 * Real missed-dose alerts + acknowledgement will be added in Mobile Phase 4.
 */
export default function CaregiverAlertsScreen() {
  return (
    <View style={styles.container}>
      <SafeHeader title="Alerts" />
      <EmptyState
        icon="notifications-outline"
        title="No Alerts"
        message="Missed-dose alerts will appear here when your connected patients miss a scheduled medication."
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
