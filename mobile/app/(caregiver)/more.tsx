import React from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing, Radius, MIN_TOUCH_TARGET } from "../../constants/spacing";
import { SafeHeader } from "../../components/SafeHeader";

/**
 * Caregiver More / Settings Screen — Placeholder
 *
 * Phase 1: UI foundation only.
 * Real profile editing + settings will be added later.
 */
export default function CaregiverMoreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  function handleLogout() {
    // Phase 1: No real session to clear — navigate back to welcome
    Alert.alert("Log Out", "Return to the welcome screen?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: () => router.replace("/"),
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <SafeHeader title="More" />
      <ScrollView
        contentContainerStyle={{
          paddingBottom: insets.bottom + Spacing["3xl"],
        }}
      >
        {/* Profile Placeholder */}
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={32} color={Colors.secondary[600]} />
          </View>
          <View>
            <Text style={styles.profileName}>Demo Caregiver</Text>
            <Text style={styles.profileEmail}>caregiver@example.com</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>Caregiver • Demo</Text>
            </View>
          </View>
        </View>

        {/* Menu */}
        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>Account</Text>
          <View style={styles.menuCard}>
            <MenuItem
              icon="person-outline"
              label="Edit Profile"
              onPress={() => {}}
            />
            <MenuItem
              icon="shield-checkmark-outline"
              label="Privacy & Security"
              onPress={() => {}}
            />
          </View>
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>App</Text>
          <View style={styles.menuCard}>
            <MenuItem
              icon="help-circle-outline"
              label="Help & Support"
              onPress={() => {}}
            />
            <MenuItem
              icon="information-circle-outline"
              label="About MediCare"
              value="v1.0.0"
              onPress={() => {}}
            />
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
          style={styles.logoutButton}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Log out"
        >
          <Ionicons
            name="log-out-outline"
            size={22}
            color={Colors.destructive[600]}
          />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

// ── Menu Item ──

function MenuItem({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.menuItem}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={22} color={Colors.slate[500]} />
      <Text style={styles.menuItemLabel}>{label}</Text>
      <View style={styles.menuItemRight}>
        {value && <Text style={styles.menuItemValue}>{value}</Text>}
        <Ionicons
          name="chevron-forward"
          size={18}
          color={Colors.slate[300]}
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  profileSection: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing["2xl"],
    gap: Spacing.base,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.secondary[50],
    borderWidth: 2,
    borderColor: Colors.secondary[200],
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: {
    ...Typography.heading3,
    color: Colors.textPrimary,
  },
  profileEmail: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  roleBadge: {
    backgroundColor: Colors.secondary[50],
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
    alignSelf: "flex-start",
    marginTop: Spacing.xs,
  },
  roleText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.secondary[600],
  },
  menuSection: {
    paddingHorizontal: Spacing["2xl"],
    marginBottom: Spacing.lg,
  },
  menuSectionTitle: {
    ...Typography.label,
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  menuCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.base,
    minHeight: MIN_TOUCH_TARGET,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuItemLabel: {
    ...Typography.body,
    color: Colors.textPrimary,
    flex: 1,
    marginLeft: Spacing.md,
  },
  menuItemRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  menuItemValue: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    marginHorizontal: Spacing["2xl"],
    marginTop: Spacing.base,
    paddingVertical: Spacing.base,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.destructive[200],
    backgroundColor: Colors.destructive[50],
    minHeight: MIN_TOUCH_TARGET,
  },
  logoutText: {
    ...Typography.bodyBold,
    color: Colors.destructive[600],
  },
});
