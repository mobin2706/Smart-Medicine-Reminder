import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../../constants/colors";
import { Typography } from "../../../constants/typography";
import { Spacing } from "../../../constants/spacing";
import { TextInput } from "../../../components/TextInput";
import { PrimaryButton } from "../../../components/PrimaryButton";
import { ErrorState } from "../../../components/ErrorState";
import { MedicineService } from "../../../services/medicine-service";
import type { Medicine, MedicineType } from "../../../types";

const MEDICINE_TYPES: MedicineType[] = [
  "TABLET",
  "CAPSULE",
  "SYRUP",
  "INJECTION",
  "DROPS",
  "OTHER",
];

export default function EditMedicineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<MedicineType>("TABLET");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("");
  const [instructions, setInstructions] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMedicine = useCallback(async () => {
    if (!id) return;
    setFetchError(null);
    const result = await MedicineService.getById(id);
    if (result.success && result.data) {
      const med = result.data;
      setMedicine(med);
      setName(med.name);
      setType(med.type);
      setDosage(med.dosage);
      setFrequency(med.frequency);
      setInstructions(med.instructions || "");
    } else {
      setFetchError(result.error || "Failed to load medicine.");
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchMedicine(); }, [fetchMedicine]);

  const handleSubmit = async () => {
    setError(null);
    if (!name.trim()) { setError("Medicine name is required."); return; }
    if (!dosage.trim()) { setError("Dosage is required."); return; }
    if (!id) return;

    setIsSubmitting(true);
    const result = await MedicineService.update(id, {
      name: name.trim(),
      type,
      dosage: dosage.trim(),
      frequency,
      instructions: instructions.trim() || undefined,
    });
    setIsSubmitting(false);

    if (result.success) {
      Alert.alert("Success", "Medicine updated successfully!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } else {
      setError(result.error || "Failed to update medicine.");
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={Colors.primary[600]} />
      </View>
    );
  }

  if (fetchError) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.neutral[700]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Medicine</Text>
          <View style={{ width: 48 }} />
        </View>
        <ErrorState message={fetchError} onRetry={fetchMedicine} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={[styles.container, { paddingTop: insets.top }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.neutral[700]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Medicine</Text>
          <View style={{ width: 48 }} />
        </View>

        {/* Error */}
        {error && (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={20} color={Colors.status.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Form */}
        <View style={styles.form}>
          <TextInput
            label="Medicine Name"
            value={name}
            onChangeText={(t) => { setName(t); setError(null); }}
          />

          <View>
            <Text style={styles.label}>Type</Text>
            <View style={styles.chipRow}>
              {MEDICINE_TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.chip, type === t && styles.chipActive]}
                  onPress={() => setType(t)}
                >
                  <Text style={[styles.chipText, type === t && styles.chipTextActive]}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TextInput
            label="Dosage"
            value={dosage}
            onChangeText={(t) => { setDosage(t); setError(null); }}
          />

          <TextInput
            label="Frequency"
            value={frequency}
            onChangeText={setFrequency}
          />

          <TextInput
            label="Instructions (optional)"
            value={instructions}
            onChangeText={setInstructions}
            multiline
          />
        </View>

        <PrimaryButton
          title={isSubmitting ? "Saving..." : "Save Changes"}
          onPress={handleSubmit}
          disabled={isSubmitting}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing["3xl"] },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xl,
  },
  backButton: { width: 48, height: 48, justifyContent: "center", alignItems: "center" },
  headerTitle: { ...Typography.h3, color: Colors.neutral[900] },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.status.error + "15",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  errorText: { ...Typography.body, color: Colors.status.error, flex: 1 },
  form: { gap: Spacing.md, marginBottom: Spacing.xl },
  label: { ...Typography.label, color: Colors.neutral[700], marginBottom: Spacing.xs },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.neutral[100],
    borderWidth: 1,
    borderColor: Colors.neutral[200],
  },
  chipActive: {
    backgroundColor: Colors.primary[50],
    borderColor: Colors.primary[600],
  },
  chipText: { ...Typography.caption, color: Colors.neutral[600] },
  chipTextActive: { color: Colors.primary[700], fontWeight: "600" },
});
