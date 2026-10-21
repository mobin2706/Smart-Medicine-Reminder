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
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing } from "../../constants/spacing";
import { SafeHeader } from "../../components/SafeHeader";
import { Card } from "../../components/Card";
import { ErrorState } from "../../components/ErrorState";
import { EmptyState } from "../../components/EmptyState";
import { AnalyticsService, type AdherenceRange } from "../../services/analytics-service";
import type { AdherenceData } from "../../types";

const RANGES: { label: string; value: AdherenceRange }[] = [
  { label: "7 Days", value: "7d" },
  { label: "30 Days", value: "30d" },
  { label: "90 Days", value: "90d" },
];

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<AdherenceData | null>(null);
  const [range, setRange] = useState<AdherenceRange>("7d");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setError(null);
    const result = await AnalyticsService.getAdherence(range);
    if (result.success && result.data) {
      setData(result.data);
    } else {
      setError(result.error || "Failed to load analytics.");
    }
    setLoading(false);
    setRefreshing(false);
  }, [range]);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  const summary = data?.summary;
  const streaks = data?.streaks;

  return (
    <View style={styles.container}>
      <SafeHeader title="Progress" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing["3xl"] }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Range Selector */}
        <View style={styles.rangePicker}>
          {RANGES.map((r) => (
            <TouchableOpacity
              key={r.value}
              style={[styles.rangeBtn, range === r.value && styles.rangeBtnActive]}
              onPress={() => setRange(r.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: range === r.value }}
            >
              <Text style={[styles.rangeBtnText, range === r.value && styles.rangeBtnTextActive]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={Colors.primary[600]} style={{ marginTop: 60 }} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchData} />
        ) : !data || !summary ? (
          <EmptyState
            icon="analytics-outline"
            title="No data yet"
            message="Start taking your medicines to see progress here."
          />
        ) : (
          <>
            {/* Completion Rate */}
            <Card style={styles.completionCard}>
              <Text style={styles.completionRate}>
                {summary.completionRate !== null ? `${summary.completionRate}%` : "—"}
              </Text>
              <Text style={styles.completionLabel}>Completion Rate</Text>
              <Text style={styles.completionRange}>{data.range.label}</Text>
            </Card>

            {/* Stats Grid */}
            <View style={styles.statsGrid}>
              <MiniStat label="Taken" value={summary.taken} color={Colors.status.success} />
              <MiniStat label="Missed" value={summary.missed} color={Colors.status.error} />
              <MiniStat label="Skipped" value={summary.skipped} color={Colors.neutral[400]} />
              <MiniStat label="Pending" value={summary.pending} color={Colors.status.warning} />
            </View>

            {/* Streaks */}
            {streaks && (
              <Card style={styles.streakCard}>
                <View style={styles.streakRow}>
                  <View style={styles.streakItem}>
                    <Text style={styles.streakEmoji}>🔥</Text>
                    <Text style={styles.streakValue}>{streaks.current}</Text>
                    <Text style={styles.streakLabel}>Current Streak</Text>
                  </View>
                  <View style={styles.streakDivider} />
                  <View style={styles.streakItem}>
                    <Text style={styles.streakEmoji}>⭐</Text>
                    <Text style={styles.streakValue}>{streaks.longest}</Text>
                    <Text style={styles.streakLabel}>Longest Streak</Text>
                  </View>
                </View>
              </Card>
            )}

            {/* Per-Medicine */}
            {data.perMedicine && data.perMedicine.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Per Medicine</Text>
                {data.perMedicine.map((med) => (
                  <Card key={med.id} style={styles.medCard}>
                    <View style={styles.medHeader}>
                      <Text style={styles.medName}>{med.name}</Text>
                      <Text style={[styles.medRate, {
                        color: (med.completionRate ?? 0) >= 80
                          ? Colors.status.success
                          : (med.completionRate ?? 0) >= 50
                            ? Colors.status.warning
                            : Colors.status.error,
                      }]}>
                        {med.completionRate !== null ? `${med.completionRate}%` : "—"}
                      </Text>
                    </View>
                    <View style={styles.medBarBg}>
                      <View
                        style={[
                          styles.medBarFill,
                          { width: `${med.completionRate ?? 0}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.medStats}>
                      {med.taken} taken • {med.missed} missed • {med.skipped} skipped
                    </Text>
                  </Card>
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Card style={styles.miniStat}>
      <Text style={[styles.miniStatValue, { color }]}>{value}</Text>
      <Text style={styles.miniStatLabel}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  rangePicker: {
    flexDirection: "row",
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  rangeBtn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
    backgroundColor: Colors.neutral[100],
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  rangeBtnActive: { backgroundColor: Colors.primary[600] },
  rangeBtnText: { ...Typography.caption, color: Colors.neutral[600], fontWeight: "600" },
  rangeBtnTextActive: { color: "#fff" },
  completionCard: { marginHorizontal: Spacing.xl, alignItems: "center", paddingVertical: Spacing.xl },
  completionRate: { fontSize: 48, fontWeight: "800", color: Colors.primary[600] },
  completionLabel: { ...Typography.body, color: Colors.neutral[600], marginTop: 4 },
  completionRange: { ...Typography.caption, color: Colors.neutral[400], marginTop: 2 },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
    marginVertical: Spacing.md,
  },
  miniStat: { width: "47%", alignItems: "center", paddingVertical: Spacing.md },
  miniStatValue: { fontSize: 24, fontWeight: "700" },
  miniStatLabel: { ...Typography.caption, color: Colors.neutral[500] },
  streakCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  streakRow: { flexDirection: "row", alignItems: "center" },
  streakItem: { flex: 1, alignItems: "center" },
  streakEmoji: { fontSize: 24, marginBottom: 4 },
  streakValue: { fontSize: 28, fontWeight: "800", color: Colors.neutral[900] },
  streakLabel: { ...Typography.caption, color: Colors.neutral[500] },
  streakDivider: { width: 1, height: 48, backgroundColor: Colors.neutral[200] },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.neutral[800],
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  medCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.sm },
  medHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  medName: { ...Typography.body, color: Colors.neutral[900], fontWeight: "600" },
  medRate: { ...Typography.body, fontWeight: "700" },
  medBarBg: { height: 8, borderRadius: 4, backgroundColor: Colors.neutral[100], marginBottom: 6 },
  medBarFill: { height: 8, borderRadius: 4, backgroundColor: Colors.primary[500] },
  medStats: { ...Typography.caption, color: Colors.neutral[500] },
});
