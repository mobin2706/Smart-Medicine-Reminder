import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../constants/colors";
import { Typography } from "../constants/typography";
import { Spacing, Radius, MIN_TOUCH_TARGET } from "../constants/spacing";
import { TextInput } from "../components/TextInput";
import { PrimaryButton } from "../components/PrimaryButton";
import type { Role } from "../types";

/**
 * Signup Screen
 *
 * Name, Email, Password, Confirm Password, and Role selector
 * (PATIENT or CAREGIVER only).
 *
 * Phase 1 — DEMO ONLY:
 * - Does NOT call the backend
 * - Does NOT create a real account
 * - Does NOT store any auth token
 * - Routes to the demo tab tree based on selected role
 *
 * ADMIN role is intentionally excluded — admin access is web-only.
 */
export default function SignupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"PATIENT" | "CAREGIVER">("PATIENT");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Name is required";
    if (!email.trim()) e.email = "Email is required";
    else if (!email.includes("@")) e.email = "Enter a valid email";
    if (!password) e.password = "Password is required";
    else if (password.length < 6)
      e.password = "Password must be at least 6 characters";
    if (password !== confirmPassword)
      e.confirmPassword = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSignup() {
    if (!validate()) return;
    setLoading(true);

    // Phase 1 — DEMO ONLY: No real registration.
    // No account is created. No token is stored. No API call is made.
    // Routes to the correct demo tab tree based on selected role.
    setTimeout(() => {
      setLoading(false);
      if (role === "CAREGIVER") {
        router.replace("/(caregiver)");
      } else {
        router.replace("/(tabs)");
      }
    }, 800);
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: insets.top + Spacing["2xl"],
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Back button */}
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons
            name="chevron-back"
            size={26}
            color={Colors.textPrimary}
          />
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Join MediCare to manage your health
          </Text>
        </View>

        {/* Role Selector */}
        <View style={styles.roleContainer}>
          <Text style={styles.roleLabel}>I am a...</Text>
          <View style={styles.roleRow}>
            <RolePill
              label="Patient"
              icon="person-outline"
              selected={role === "PATIENT"}
              onPress={() => setRole("PATIENT")}
            />
            <RolePill
              label="Caregiver"
              icon="people-outline"
              selected={role === "CAREGIVER"}
              onPress={() => setRole("CAREGIVER")}
            />
          </View>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <TextInput
            label="Full Name"
            icon="person-outline"
            value={name}
            onChangeText={setName}
            placeholder="John Doe"
            autoComplete="name"
            error={errors.name}
          />
          <TextInput
            label="Email Address"
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoComplete="email"
            error={errors.email}
          />
          <TextInput
            label="Password"
            icon="lock-closed-outline"
            value={password}
            onChangeText={setPassword}
            placeholder="At least 6 characters"
            isPassword
            error={errors.password}
          />
          <TextInput
            label="Confirm Password"
            icon="lock-closed-outline"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter your password"
            isPassword
            error={errors.confirmPassword}
          />
          <PrimaryButton
            title="Create Account"
            onPress={handleSignup}
            loading={loading}
            style={styles.submitButton}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Text
            style={styles.footerLink}
            onPress={() => router.replace("/login")}
          >
            Log In
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Role Selector Pill ──

function RolePill({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.rolePill, selected && styles.rolePillSelected]}
      activeOpacity={0.8}
      accessible
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label} role`}
    >
      <Ionicons
        name={icon}
        size={22}
        color={selected ? Colors.primary[600] : Colors.textMuted}
      />
      <Text
        style={[styles.rolePillText, selected && styles.rolePillTextSelected]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: Spacing["2xl"],
  },
  backButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  header: {
    marginBottom: Spacing.xl,
  },
  title: {
    ...Typography.heading1,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  roleContainer: {
    marginBottom: Spacing.xl,
  },
  roleLabel: {
    ...Typography.label,
    color: Colors.slate[700],
    marginBottom: Spacing.sm,
  },
  roleRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  rolePill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.base,
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    minHeight: MIN_TOUCH_TARGET,
  },
  rolePillSelected: {
    borderColor: Colors.primary[600],
    backgroundColor: Colors.primary[50],
  },
  rolePillText: {
    ...Typography.bodyBold,
    color: Colors.textMuted,
  },
  rolePillTextSelected: {
    color: Colors.primary[600],
  },
  form: {
    flex: 1,
  },
  submitButton: {
    marginTop: Spacing.base,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: Spacing.xl,
    paddingVertical: Spacing.base,
  },
  footerText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  footerLink: {
    ...Typography.bodyBold,
    color: Colors.primary[600],
  },
});
