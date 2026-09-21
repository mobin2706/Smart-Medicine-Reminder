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
 * More / Settings Screen
 *
 * Phase 1: Menu list with placeholder actions.
 */
export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  function handleLogout() {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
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
        {/* ── Profile Section ── */}
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={32} color={Colors.primary[600]} />
          </View>
          <View>
            <Text style={styles.profileName}>John Demo</Text>
            <Text style={styles.profileEmail}>john@example.com</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>Patient • Demo</Text>
            </View>
          </View>
        </View>

        {/* ── Menu Sections ── */}
        <MenuSection title="Health">
          <MenuItem
            icon="people-outline"
            label="Caregiver Connections"
            onPress={() => {}}
          />
          <MenuItem
            icon="notifications-outline"
            label="Notifications"
            onPress={() => {}}
          />
          <MenuItem
            icon="chatbubbles-outline"
            label="AI Health Assistant"
            onPress={() => {}}
          />
        </MenuSection>

        <MenuSection title="Account">
          <MenuItem
            icon="person-outline"
            label="Edit Profile"
            onPress={() => {}}
          />
          <MenuItem
            icon="time-outline"
            label="Timezone"
            value="Asia/Kolkata"
            onPress={() => {}}
          />
          <MenuItem
            icon="shield-checkmark-outline"
            label="Privacy & Security"
            onPress={() => {}}
          />
        </MenuSection>

        <MenuSection title="App">
          <MenuItem
            icon="megaphone-outline"
            label="Promotions"
            onPress={() => {}}
          />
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
        </MenuSection>

        {/* ── Logout ── */}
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

// ── Menu Section ──

function MenuSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.menuSection}>
      <Text style={styles.menuSectionTitle}>{title}</Text>
      <View style={styles.menuCard}>{children}</View>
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

  // Profile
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
    backgroundColor: Colors.primary[50],
    borderWidth: 2,
    borderColor: Colors.primary[200],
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
    backgroundColor: Colors.primary[50],
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
    alignSelf: "flex-start",
    marginTop: Spacing.xs,
  },
  roleText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.primary[600],
  },

  // Menu Section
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

  // Logout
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
