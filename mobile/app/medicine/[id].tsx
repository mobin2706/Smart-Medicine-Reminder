import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing } from "../../constants/spacing";
import { Card } from "../../components/Card";
import { StatusBadge } from "../../components/StatusBadge";
import { ErrorState } from "../../components/ErrorState";
import { MedicineService } from "../../services/medicine-service";
import type { Medicine } from "../../types";

export default function MedicineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMedicine = useCallback(async () => {
    if (!id) return;
    setError(null);
    const result = await MedicineService.getById(id);
    if (result.success && result.data) {
      setMedicine(result.data);
    } else {
      setError(result.error || "Failed to load medicine.");
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchMedicine(); }, [fetchMedicine]);

  const handleDelete = () => {
    Alert.alert(
      "Delete Medicine",
      `Are you sure you want to delete ${medicine?.name}? This will also remove all schedule and log data.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (!id) return;
            const result = await MedicineService.delete(id);
            if (result.success) {
              router.back();
            } else {
              Alert.alert("Error", result.error || "Failed to delete medicine.");
            }
          },
        },
      ]
    );
  };

  const handleToggleActive = async () => {
    if (!medicine || !id) return;
    const result = await MedicineService.update(id, {
      isActive: !medicine.isActive,
    });
    if (result.success && result.data) {
      setMedicine(result.data);
    } else {
      Alert.alert("Error", result.error || "Failed to update medicine.");
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={{ paddingTop: insets.top }}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing["3xl"] }}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.neutral[700]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Medicine Details</Text>
          <TouchableOpacity onPress={() => id && router.push(`/medicine/${id}/edit`)} style={styles.backButton}>
            <Ionicons name="create-outline" size={24} color={Colors.primary[600]} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={Colors.primary[600]} style={{ marginTop: 60 }} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchMedicine} />
        ) : medicine ? (
          <View style={styles.body}>
            {/* Name + Status */}
            <View style={styles.nameRow}>
              <View style={styles.medIcon}>
                <Ionicons name="medical" size={28} color={Colors.primary[600]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.medName}>{medicine.name}</Text>
                <Text style={styles.medType}>{medicine.type} • {medicine.dosage}</Text>
              </View>
              <StatusBadge
                label={medicine.isActive ? "Active" : "Paused"}
                variant={medicine.isActive ? "success" : "neutral"}
              />
            </View>

            {/* Details */}
            <Card style={styles.detailCard}>
              <DetailRow label="Frequency" value={medicine.frequency} />
              <DetailRow label="Dosage" value={medicine.dosage} />
              {medicine.instructions && (
                <DetailRow label="Instructions" value={medicine.instructions} />
              )}
              <DetailRow
                label="Start Date"
                value={new Date(medicine.startDate).toLocaleDateString()}
              />
              {medicine.endDate && (
                <DetailRow
                  label="End Date"
                  value={new Date(medicine.endDate).toLocaleDateString()}
                />
              )}
            </Card>

            {/* Schedules */}
            {medicine.schedules && medicine.schedules.length > 0 && (
              <Card style={styles.detailCard}>
                <Text style={styles.sectionTitle}>Reminder Schedule</Text>
                {medicine.schedules.map((s) => (
                  <View key={s.id} style={styles.scheduleItem}>
                    <Ionicons name="alarm-outline" size={18} color={Colors.primary[500]} />
                    <Text style={styles.scheduleTime}>{s.reminderTime}</Text>
                    <Text style={styles.scheduleDay}>
                      {s.dayOfWeek !== null && s.dayOfWeek !== undefined
                        ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][s.dayOfWeek]
                        : "Every day"}
                    </Text>
                  </View>
                ))}
              </Card>
            )}

            {/* Actions */}
            <View style={styles.actionSection}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.toggleBtn]}
                onPress={handleToggleActive}
                accessibilityRole="button"
              >
                <Ionicons
                  name={medicine.isActive ? "pause-circle-outline" : "play-circle-outline"}
                  size={22}
                  color={Colors.primary[600]}
                />
                <Text style={styles.toggleText}>
                  {medicine.isActive ? "Pause Medicine" : "Resume Medicine"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={handleDelete}
                accessibilityRole="button"
              >
                <Ionicons name="trash-outline" size={22} color={Colors.status.error} />
                <Text style={styles.deleteText}>Delete Medicine</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  backButton: { width: 48, height: 48, justifyContent: "center", alignItems: "center" },
  headerTitle: { ...Typography.h3, color: Colors.neutral[900] },
  body: { paddingHorizontal: Spacing.xl },
  nameRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md, marginBottom: Spacing.lg },
  medIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: Colors.primary[50],
    justifyContent: "center",
    alignItems: "center",
  },
  medName: { ...Typography.h2, color: Colors.neutral[900] },
  medType: { ...Typography.body, color: Colors.neutral[500] },
  detailCard: { marginBottom: Spacing.md },
  sectionTitle: {
    ...Typography.label,
    color: Colors.neutral[600],
    marginBottom: Spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[50],
  },
  detailLabel: { ...Typography.body, color: Colors.neutral[500] },
  detailValue: { ...Typography.body, color: Colors.neutral[900], fontWeight: "600" },
  scheduleItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: 6,
  },
  scheduleTime: { ...Typography.body, color: Colors.neutral[900], fontWeight: "600" },
  scheduleDay: { ...Typography.caption, color: Colors.neutral[500] },
  actionSection: { marginTop: Spacing.xl, gap: Spacing.sm },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    gap: Spacing.sm,
    minHeight: 52,
  },
  toggleBtn: { backgroundColor: Colors.primary[50], borderWidth: 1, borderColor: Colors.primary[200] },
  toggleText: { ...Typography.body, color: Colors.primary[600], fontWeight: "600" },
  deleteBtn: { backgroundColor: Colors.status.error + "10", borderWidth: 1, borderColor: Colors.status.error + "30" },
  deleteText: { ...Typography.body, color: Colors.status.error, fontWeight: "600" },
});
