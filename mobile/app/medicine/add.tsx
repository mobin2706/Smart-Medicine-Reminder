import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing } from "../../constants/spacing";
import { TextInput } from "../../components/TextInput";
import { PrimaryButton } from "../../components/PrimaryButton";
import { MedicineService } from "../../services/medicine-service";
import type { MedicineType } from "../../types";

const MEDICINE_TYPES: MedicineType[] = [
  "TABLET",
  "CAPSULE",
  "SYRUP",
  "INJECTION",
  "DROPS",
  "OTHER",
];

const FREQUENCIES = [
  "Once daily",
  "Twice daily",
  "Three times daily",
  "Four times daily",
  "Every other day",
  "Weekly",
  "As needed",
];

export default function AddMedicineScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState("");
  const [type, setType] = useState<MedicineType>("TABLET");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("Once daily");
  const [instructions, setInstructions] = useState("");
  const [reminderTime, setReminderTime] = useState("08:00");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);

    if (!name.trim()) { setError("Medicine name is required."); return; }
    if (!dosage.trim()) { setError("Dosage is required (e.g., 500mg)."); return; }

    setIsSubmitting(true);
    const result = await MedicineService.create({
      name: name.trim(),
      type,
      dosage: dosage.trim(),
      frequency,
      instructions: instructions.trim() || undefined,
      startDate: new Date().toISOString(),
      schedules: [{ reminderTime }],
    });
    setIsSubmitting(false);

    if (result.success) {
      Alert.alert("Success", "Medicine added successfully!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } else {
      setError(result.error || "Failed to add medicine.");
    }
  };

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
          <Text style={styles.title}>Add Medicine</Text>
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
            placeholder="e.g., Metformin"
            value={name}
            onChangeText={(t) => { setName(t); setError(null); }}
          />

          {/* Type Selector */}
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
            placeholder="e.g., 500mg"
            value={dosage}
            onChangeText={(t) => { setDosage(t); setError(null); }}
          />

          {/* Frequency Selector */}
          <View>
            <Text style={styles.label}>Frequency</Text>
            <View style={styles.chipRow}>
              {FREQUENCIES.map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[styles.chip, frequency === f && styles.chipActive]}
                  onPress={() => setFrequency(f)}
                >
                  <Text style={[styles.chipText, frequency === f && styles.chipTextActive]}>
                    {f}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TextInput
            label="Reminder Time (HH:mm)"
            placeholder="08:00"
            value={reminderTime}
            onChangeText={setReminderTime}
          />

          <TextInput
            label="Instructions (optional)"
            placeholder="e.g., After food, With water"
            value={instructions}
            onChangeText={setInstructions}
            multiline
          />
        </View>

        <PrimaryButton
          title={isSubmitting ? "Adding..." : "Add Medicine"}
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
  title: { ...Typography.h2, color: Colors.neutral[900] },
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
