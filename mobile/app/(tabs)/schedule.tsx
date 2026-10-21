import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing } from "../../constants/spacing";
import { SafeHeader } from "../../components/SafeHeader";
import { Card } from "../../components/Card";
import { ErrorState } from "../../components/ErrorState";
import { EmptyState } from "../../components/EmptyState";
import { DoseService, SNOOZE_DURATIONS } from "../../services/dose-service";
import type { MedicineLog } from "../../types";

export default function ScheduleScreen() {
  const insets = useSafeAreaInsets();
  const [logs, setLogs] = useState<MedicineLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchDoses = useCallback(async () => {
    setError(null);
    const result = await DoseService.getTodayDoses();
    if (result.success && result.data) {
      setLogs(result.data);
    } else {
      setError(result.error || "Failed to load schedule.");
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { fetchDoses(); }, [fetchDoses]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDoses();
  }, [fetchDoses]);

  const handleTaken = async (logId: string) => {
    setActionLoading(logId);
    const result = await DoseService.markTaken(logId);
    setActionLoading(null);
    if (result.success) {
      fetchDoses();
    } else {
      Alert.alert("Error", result.error || "Failed to mark as taken.");
    }
  };

  const handleSnooze = (logId: string) => {
    Alert.alert(
      "Snooze",
      "Snooze this dose for how long?",
      [
        ...SNOOZE_DURATIONS.map((d) => ({
          text: `${d} minutes`,
          onPress: () => {
            void (async () => {
              setActionLoading(logId);
              const result = await DoseService.snooze(logId, d);
              setActionLoading(null);
              if (result.success) {
                fetchDoses();
              } else {
                Alert.alert("Error", result.error || "Failed to snooze.");
              }
            })();
          },
        })),
        { text: "Cancel", style: "cancel" as const },
      ]
    );
  };

  const handleSkip = (logId: string) => {
    Alert.alert("Skip Dose", "Are you sure you want to skip this dose?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Skip",
        style: "destructive",
        onPress: async () => {
          setActionLoading(logId);
          const result = await DoseService.skip(logId);
          setActionLoading(null);
          if (result.success) {
            fetchDoses();
          } else {
            Alert.alert("Error", result.error || "Failed to skip.");
          }
        },
      },
    ]);
  };

  const canAct = (status: string) => status === "PENDING" || status === "SNOOZED";

  return (
    <View style={styles.container}>
      <SafeHeader title="Today's Schedule" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing["3xl"] }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {loading ? (
          <ActivityIndicator size="large" color={Colors.primary[600]} style={{ marginTop: 60 }} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchDoses} />
        ) : logs.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="No medicines scheduled for today"
            message="Your schedule will appear here when you have medicines."
          />
        ) : (
          logs.map((log) => (
            <Card key={log.id} style={styles.doseCard}>
              <View style={styles.doseHeader}>
                <View style={styles.doseIconWrap}>
                  <Ionicons name="medical" size={20} color={Colors.primary[600]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.doseName}>{log.medicine?.name || "Medicine"}</Text>
                  <Text style={styles.doseInfo}>
                    {log.medicine?.dosage} •{" "}
                    {new Date(log.scheduledTime).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                  {log.medicine?.instructions && (
                    <Text style={styles.doseInstructions}>{log.medicine.instructions}</Text>
                  )}
                </View>
                <StatusDot status={log.status} />
              </View>

              {canAct(log.status) && (
                <View style={styles.actions}>
                  {actionLoading === log.id ? (
                    <ActivityIndicator size="small" color={Colors.primary[600]} />
                  ) : (
                    <>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.takenBtn]}
                        onPress={() => handleTaken(log.id)}
                        accessibilityLabel="Mark as taken"
                      >
                        <Ionicons name="checkmark" size={18} color="#fff" />
                        <Text style={styles.actionBtnTextLight}>Taken</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.snoozeBtn]}
                        onPress={() => handleSnooze(log.id)}
                        accessibilityLabel="Snooze"
                      >
                        <Ionicons name="time-outline" size={18} color={Colors.primary[600]} />
                        <Text style={styles.actionBtnTextDark}>Snooze</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.skipBtn]}
                        onPress={() => handleSkip(log.id)}
                        accessibilityLabel="Skip"
                      >
                        <Ionicons name="close-outline" size={18} color={Colors.neutral[500]} />
                        <Text style={styles.actionBtnTextMuted}>Skip</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              )}

              {log.status === "SNOOZED" && log.snoozedUntil && (
                <Text style={styles.snoozedLabel}>
                  Snoozed until{" "}
                  {new Date(log.snoozedUntil).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              )}
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function StatusDot({ status }: { status: string }) {
  const color = {
    PENDING: Colors.status.warning,
    SNOOZED: Colors.primary[400],
    TAKEN: Colors.status.success,
    MISSED: Colors.status.error,
    SKIPPED: Colors.neutral[400],
  }[status] || Colors.neutral[300];

  return (
    <View style={styles.statusContainer}>
      <View style={[styles.statusDot, { backgroundColor: color }]} />
      <Text style={[styles.statusText, { color }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  doseCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.sm },
  doseHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  doseIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.primary[50],
    justifyContent: "center",
    alignItems: "center",
  },
  doseName: { ...Typography.body, color: Colors.neutral[900], fontWeight: "600" },
  doseInfo: { ...Typography.caption, color: Colors.neutral[500] },
  doseInstructions: { ...Typography.caption, color: Colors.primary[500], marginTop: 2 },
  statusContainer: { alignItems: "center", gap: 4 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { ...Typography.caption, fontSize: 10, fontWeight: "700", textTransform: "uppercase" },
  actions: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral[100],
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 8,
    gap: 4,
    minHeight: 44,
  },
  takenBtn: { backgroundColor: Colors.status.success },
  snoozeBtn: { backgroundColor: Colors.primary[50], borderWidth: 1, borderColor: Colors.primary[200] },
  skipBtn: { backgroundColor: Colors.neutral[100] },
  actionBtnTextLight: { ...Typography.caption, color: "#fff", fontWeight: "700" },
  actionBtnTextDark: { ...Typography.caption, color: Colors.primary[600], fontWeight: "700" },
  actionBtnTextMuted: { ...Typography.caption, color: Colors.neutral[500], fontWeight: "600" },
  snoozedLabel: {
    ...Typography.caption,
    color: Colors.primary[500],
    textAlign: "center",
    marginTop: Spacing.sm,
    fontStyle: "italic",
  },
});
