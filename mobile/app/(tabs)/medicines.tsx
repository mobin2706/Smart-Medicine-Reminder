import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing } from "../../constants/spacing";
import { SafeHeader } from "../../components/SafeHeader";
import { Card } from "../../components/Card";
import { ErrorState } from "../../components/ErrorState";
import { EmptyState } from "../../components/EmptyState";
import { StatusBadge } from "../../components/StatusBadge";
import { MedicineService } from "../../services/medicine-service";
import type { Medicine } from "../../types";

export default function MedicinesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMedicines = useCallback(async () => {
    setError(null);
    const result = await MedicineService.getAll();
    if (result.success && result.data) {
      setMedicines(result.data);
    } else {
      setError(result.error || "Failed to load medicines.");
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { fetchMedicines(); }, [fetchMedicines]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchMedicines();
  }, [fetchMedicines]);

  return (
    <View style={styles.container}>
      <SafeHeader
        title="My Medicines"
        rightIcon="add-circle-outline"
        onRightPress={() => router.push("/medicine/add")}
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing["3xl"] }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {loading ? (
          <ActivityIndicator size="large" color={Colors.primary[600]} style={{ marginTop: 60 }} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchMedicines} />
        ) : medicines.length === 0 ? (
          <EmptyState
            icon="medical-outline"
            title="No medicines added yet"
            message="Tap + to add your first medicine."
          />
        ) : (
          medicines.map((med) => (
            <TouchableOpacity
              key={med.id}
              onPress={() => router.push(`/medicine/${med.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`View ${med.name}`}
            >
              <Card style={styles.medicineCard}>
                <View style={styles.medIcon}>
                  <Ionicons name="medical" size={24} color={Colors.primary[600]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.medName}>{med.name}</Text>
                  <Text style={styles.medInfo}>
                    {med.dosage} • {med.type} • {med.frequency}
                  </Text>
                  {med.schedules && med.schedules.length > 0 && (
                    <Text style={styles.medSchedule}>
                      ⏰ {med.schedules.map((s) => s.reminderTime).join(", ")}
                    </Text>
                  )}
                </View>
                <StatusBadge
                  label={med.isActive ? "Active" : "Paused"}
                  variant={med.isActive ? "success" : "neutral"}
                />
              </Card>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  medicineCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  medIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primary[50],
    justifyContent: "center",
    alignItems: "center",
  },
  medName: { ...Typography.bodyLarge, color: Colors.neutral[900], fontWeight: "600" },
  medInfo: { ...Typography.caption, color: Colors.neutral[500] },
  medSchedule: { ...Typography.caption, color: Colors.primary[500], marginTop: 2 },
});
