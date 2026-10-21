import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../constants/colors";
import { Typography } from "../constants/typography";
import { Spacing } from "../constants/spacing";
import { TextInput } from "../components/TextInput";
import { PrimaryButton } from "../components/PrimaryButton";
import { useAuth } from "../context/auth-context";

/**
 * Signup Screen — Real registration against the MediCare backend.
 * Only PATIENT and CAREGIVER roles allowed.
 * Auto-login after successful registration.
 */
export default function SignupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signup } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"PATIENT" | "CAREGIVER">("PATIENT");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignup = async () => {
    setError(null);

    if (!name.trim()) { setError("Please enter your name."); return; }
    if (name.trim().length < 2) { setError("Name must be at least 2 characters."); return; }
    if (!email.trim()) { setError("Please enter your email."); return; }
    if (!password) { setError("Please enter a password."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }

    setIsSubmitting(true);
    const err = await signup({
      name: name.trim(),
      email: email.trim(),
      password,
      role,
    });
    setIsSubmitting(false);

    if (err) {
      setError(err);
    }
    // On success, AuthContext handles navigation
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
        {/* Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Ionicons name="arrow-back" size={24} color={Colors.neutral[700]} />
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join MediCare to manage your health</Text>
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
            label="Full Name"
            placeholder="Your full name"
            value={name}
            onChangeText={(t) => { setName(t); setError(null); }}
            autoCapitalize="words"
            autoComplete="name"
          />
          <TextInput
            label="Email"
            placeholder="your@email.com"
            value={email}
            onChangeText={(t) => { setEmail(t); setError(null); }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <View>
            <TextInput
              label="Password"
              placeholder="At least 8 characters"
              value={password}
              onChangeText={(t) => { setPassword(t); setError(null); }}
              secureTextEntry={!showPassword}
              autoComplete="new-password"
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
              accessibilityLabel={showPassword ? "Hide password" : "Show password"}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={22}
                color={Colors.neutral[400]}
              />
            </TouchableOpacity>
          </View>
          <TextInput
            label="Confirm Password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChangeText={(t) => { setConfirmPassword(t); setError(null); }}
            secureTextEntry={!showPassword}
          />

          {/* Role Selector */}
          <View>
            <Text style={styles.roleLabel}>I am a</Text>
            <View style={styles.rolePicker}>
              <TouchableOpacity
                style={[styles.roleOption, role === "PATIENT" && styles.roleOptionActive]}
                onPress={() => setRole("PATIENT")}
                accessibilityRole="radio"
                accessibilityState={{ selected: role === "PATIENT" }}
              >
                <Ionicons
                  name="person-outline"
                  size={24}
                  color={role === "PATIENT" ? Colors.primary[700] : Colors.neutral[400]}
                />
                <Text style={[styles.roleText, role === "PATIENT" && styles.roleTextActive]}>
                  Patient
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.roleOption, role === "CAREGIVER" && styles.roleOptionActive]}
                onPress={() => setRole("CAREGIVER")}
                accessibilityRole="radio"
                accessibilityState={{ selected: role === "CAREGIVER" }}
              >
                <Ionicons
                  name="people-outline"
                  size={24}
                  color={role === "CAREGIVER" ? Colors.primary[700] : Colors.neutral[400]}
                />
                <Text style={[styles.roleText, role === "CAREGIVER" && styles.roleTextActive]}>
                  Caregiver
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Submit */}
        <PrimaryButton
          title={isSubmitting ? "Creating Account..." : "Create Account"}
          onPress={handleSignup}
          disabled={isSubmitting}
        />

        {/* Login link */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.replace("/login")}>
            <Text style={styles.footerLink}>Log In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing["3xl"],
  },
  backButton: {
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  header: {
    marginBottom: Spacing.xl,
  },
  title: {
    ...Typography.h1,
    color: Colors.neutral[900],
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.neutral[500],
  },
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
  errorText: {
    ...Typography.body,
    color: Colors.status.error,
    flex: 1,
  },
  form: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  eyeButton: {
    position: "absolute",
    right: 12,
    bottom: 12,
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  roleLabel: {
    ...Typography.label,
    color: Colors.neutral[700],
    marginBottom: Spacing.sm,
  },
  rolePicker: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  roleOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.neutral[200],
    backgroundColor: Colors.surface,
    gap: Spacing.sm,
    minHeight: 56,
  },
  roleOptionActive: {
    borderColor: Colors.primary[600],
    backgroundColor: Colors.primary[50],
  },
  roleText: {
    ...Typography.body,
    color: Colors.neutral[500],
    fontWeight: "600",
  },
  roleTextActive: {
    color: Colors.primary[700],
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: Spacing.xl,
  },
  footerText: {
    ...Typography.body,
    color: Colors.neutral[500],
  },
  footerLink: {
    ...Typography.body,
    color: Colors.primary[600],
    fontWeight: "600",
  },
});
