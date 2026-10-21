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
import { useAuth } from "../../context/auth-context";
import { DoseService } from "../../services/dose-service";
import type { MedicineLog } from "../../types";

export default function PatientDashboard() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const [logs, setLogs] = useState<MedicineLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setError(null);
    const result = await DoseService.getTodayDoses();
    if (result.success && result.data) {
      setLogs(result.data);
    } else {
      setError(result.error || "Failed to load today's schedule.");
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  // Compute stats
  const taken = logs.filter((l) => l.status === "TAKEN").length;
  const pending = logs.filter((l) => l.status === "PENDING" || l.status === "SNOOZED").length;
  const missed = logs.filter((l) => l.status === "MISSED").length;
  const total = logs.length;

  const nextDose = logs.find(
    (l) => l.status === "PENDING" || l.status === "SNOOZED"
  );

  const greeting = getGreeting();

  return (
    <View style={styles.container}>
      <SafeHeader title="Dashboard" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing["3xl"] }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Greeting */}
        <View style={styles.greetingSection}>
          <Text style={styles.greeting}>{greeting},</Text>
          <Text style={styles.userName}>{user?.name || "Patient"}</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={Colors.primary[600]} style={{ marginTop: 60 }} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchData} />
        ) : (
          <>
            {/* Stats Row */}
            <View style={styles.statsRow}>
              <StatCard label="Taken" value={taken} color={Colors.status.success} icon="checkmark-circle" />
              <StatCard label="Pending" value={pending} color={Colors.status.warning} icon="time" />
              <StatCard label="Missed" value={missed} color={Colors.status.error} icon="close-circle" />
            </View>

            {/* Progress Bar */}
            {total > 0 && (
              <Card style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressLabel}>Today&apos;s Progress</Text>
                  <Text style={styles.progressValue}>
                    {taken}/{total} doses
                  </Text>
                </View>
                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${total > 0 ? (taken / total) * 100 : 0}%` },
                    ]}
                  />
                </View>
              </Card>
            )}

            {/* Next Dose */}
            {nextDose && nextDose.medicine && (
              <Card style={styles.nextDoseCard}>
                <Text style={styles.nextDoseLabel}>Next Dose</Text>
                <View style={styles.nextDoseRow}>
                  <View style={styles.nextDoseIcon}>
                    <Ionicons name="medical" size={24} color={Colors.primary[600]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.nextDoseName}>{nextDose.medicine.name}</Text>
                    <Text style={styles.nextDoseInfo}>
                      {nextDose.medicine.dosage} •{" "}
                      {new Date(nextDose.scheduledTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                </View>
              </Card>
            )}

            {/* Today's Doses */}
            <Text style={styles.sectionTitle}>Today&apos;s Schedule</Text>
            {logs.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="No doses today"
                message="No medicines scheduled for today."
              />
            ) : (
              logs.map((log) => (
                <DoseItem key={log.id} log={log} />
              ))
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function StatCard({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: number;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <Card style={styles.statCard}>
      <Ionicons name={icon} size={24} color={color} />
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );
}

function DoseItem({ log }: { log: MedicineLog }) {
  const statusColor = {
    PENDING: Colors.status.warning,
    SNOOZED: Colors.primary[400],
    TAKEN: Colors.status.success,
    MISSED: Colors.status.error,
    SKIPPED: Colors.neutral[400],
  }[log.status];

  return (
    <Card style={styles.doseItem}>
      <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.doseName}>{log.medicine?.name || "Medicine"}</Text>
        <Text style={styles.doseInfo}>
          {log.medicine?.dosage} •{" "}
          {new Date(log.scheduledTime).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
      </View>
      <Text style={[styles.doseStatus, { color: statusColor }]}>
        {log.status}
      </Text>
    </Card>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  greetingSection: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  greeting: { ...Typography.body, color: Colors.neutral[500] },
  userName: { ...Typography.h2, color: Colors.neutral[900] },
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.md,
    gap: 4,
  },
  statValue: { ...Typography.h2, fontSize: 28 },
  statLabel: { ...Typography.caption, color: Colors.neutral[500] },
  progressCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  progressLabel: { ...Typography.label, color: Colors.neutral[600] },
  progressValue: { ...Typography.label, color: Colors.primary[600] },
  progressBarBg: {
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.neutral[100],
  },
  progressBarFill: {
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary[500],
  },
  nextDoseCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  nextDoseLabel: {
    ...Typography.caption,
    color: Colors.primary[600],
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: Spacing.sm,
    letterSpacing: 1,
  },
  nextDoseRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  nextDoseIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primary[50],
    justifyContent: "center",
    alignItems: "center",
  },
  nextDoseName: { ...Typography.bodyLarge, color: Colors.neutral[900], fontWeight: "600" },
  nextDoseInfo: { ...Typography.body, color: Colors.neutral[500] },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.neutral[800],
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  doseItem: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.xs,
    gap: Spacing.md,
  },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
  doseName: { ...Typography.body, color: Colors.neutral[900], fontWeight: "600" },
  doseInfo: { ...Typography.caption, color: Colors.neutral[500] },
  doseStatus: { ...Typography.caption, fontWeight: "700", textTransform: "uppercase" },
});
