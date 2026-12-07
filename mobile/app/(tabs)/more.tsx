import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Typography } from "../../constants/typography";
import { Spacing } from "../../constants/spacing";
import { SafeHeader } from "../../components/SafeHeader";
import { Card } from "../../components/Card";
import { useAuth } from "../../context/auth-context";
import { useNotifications } from "../../context/notification-context";

const MENU_SECTIONS = [
  {
    title: "Health",
    items: [
      { icon: "medical-outline" as const, label: "My Medicines", route: "/(tabs)/medicines" },
      { icon: "calendar-outline" as const, label: "Schedule", route: "/(tabs)/schedule" },
      { icon: "analytics-outline" as const, label: "Progress", route: "/(tabs)/progress" },
    ],
  },
  {
    title: "Account",
    items: [
      { icon: "notifications-outline" as const, label: "Notifications", route: "/notifications" },
      { icon: "settings-outline" as const, label: "Settings", route: null },
      { icon: "help-circle-outline" as const, label: "Help & Support", route: null },
    ],
  },
];

export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout } = useAuth();
  const {
    isRegistered,
    permissionStatus,
    registrationError,
    registerPush,
    openNotificationSettings,
  } = useNotifications();

  const handleNotificationSetup = async () => {
    if (permissionStatus === "denied") {
      openNotificationSettings();
      return;
    }
    const result = await registerPush();
    if (!result.success && result.permissionStatus === "denied") {
      Alert.alert(
        "Notifications Turned Off",
        "To receive medicine reminders, open Android Settings → Apps → MediCare → Notifications and allow notifications.",
        [
          { text: "Not Now", style: "cancel" },
          { text: "Open Settings", onPress: () => openNotificationSettings() },
        ]
      );
    }
  };

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/");
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <SafeHeader title="More" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + Spacing["3xl"] }}>
        {/* Profile Section */}
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={32} color={Colors.primary[600]} />
          </View>
          <View>
            <Text style={styles.profileName}>{user?.name || "User"}</Text>
            <Text style={styles.profileEmail}>{user?.email || ""}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{user?.role || "Patient"}</Text>
            </View>
          </View>
        </View>

        {/* Push Notification Status (Patient only) */}
        {user?.role === "PATIENT" && (
          <View style={styles.pushStatusSection}>
            <Card>
              <View style={styles.pushStatusHeader}>
                <View style={styles.pushStatusTitleRow}>
                  <Ionicons
                    name={isRegistered ? "notifications" : "notifications-off-outline"}
                    size={22}
                    color={isRegistered ? Colors.success[600] : Colors.warning[600]}
                  />
                  <Text style={styles.pushStatusTitle}>Medicine Push Alerts</Text>
                </View>
                <View
                  style={[
                    styles.pushBadge,
                    isRegistered ? styles.pushBadgeEnabled : styles.pushBadgeDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.pushBadgeText,
                      isRegistered
                        ? styles.pushBadgeTextEnabled
                        : styles.pushBadgeTextDisabled,
                    ]}
                  >
                    {isRegistered ? "Enabled" : "Not Enabled"}
                  </Text>
                </View>
              </View>

              {!isRegistered && (
                <>
                  <Text style={styles.pushStatusHelp}>
                    {permissionStatus === "denied"
                      ? "Notification permission is turned off. Open Android Settings → Apps → MediCare → Notifications to enable reminders."
                      : registrationError ||
                        "Enable notifications to receive medicine reminders even when the app is closed."}
                  </Text>
                  <TouchableOpacity
                    style={styles.pushActionButton}
                    onPress={handleNotificationSetup}
                    accessibilityRole="button"
                    accessibilityLabel={
                      permissionStatus === "denied"
                        ? "Open Android Settings"
                        : "Enable Notifications"
                    }
                  >
                    <Text style={styles.pushActionText}>
                      {permissionStatus === "denied"
                        ? "Open Android Settings"
                        : permissionStatus === "granted"
                        ? "Retry Registration"
                        : "Enable Notifications"}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </Card>
          </View>
        )}

        {/* Menu Sections */}
        {MENU_SECTIONS.map((section) => (
          <View key={section.title} style={styles.menuSection}>
            <Text style={styles.menuSectionTitle}>{section.title}</Text>
            {section.items.map((item) => (
              <TouchableOpacity
                key={item.label}
                style={styles.menuItem}
                onPress={() => {
                  if (item.route) router.push(item.route as never);
                }}
                accessibilityRole="button"
                accessibilityLabel={item.label}
              >
                <Ionicons name={item.icon} size={22} color={Colors.neutral[600]} />
                <Text style={styles.menuItemText}>{item.label}</Text>
                <Ionicons name="chevron-forward" size={18} color={Colors.neutral[300]} />
              </TouchableOpacity>
            ))}
          </View>
        ))}

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          accessibilityRole="button"
          accessibilityLabel="Log out"
        >
          <Ionicons name="log-out-outline" size={22} color={Colors.status.error} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>MediCare v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  profileSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    marginHorizontal: Spacing.xl,
    borderRadius: 16,
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary[50],
    justifyContent: "center",
    alignItems: "center",
  },
  profileName: { ...Typography.h3, color: Colors.neutral[900] },
  profileEmail: { ...Typography.caption, color: Colors.neutral[500] },
  roleBadge: {
    alignSelf: "flex-start",
    backgroundColor: Colors.primary[50],
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  roleText: { ...Typography.caption, color: Colors.primary[700], fontWeight: "600" },
  menuSection: { marginBottom: Spacing.lg, paddingHorizontal: Spacing.xl },
  pushStatusSection: { marginBottom: Spacing.lg, paddingHorizontal: Spacing.xl },
  pushStatusHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  pushStatusTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flex: 1,
  },
  pushStatusTitle: { ...Typography.bodyBold, color: Colors.neutral[800] },
  pushBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pushBadgeEnabled: { backgroundColor: Colors.success[50] },
  pushBadgeDisabled: { backgroundColor: Colors.warning[50] },
  pushBadgeText: { ...Typography.caption, fontWeight: "700" },
  pushBadgeTextEnabled: { color: Colors.success[700] },
  pushBadgeTextDisabled: { color: Colors.warning[700] },
  pushStatusHelp: {
    ...Typography.caption,
    color: Colors.neutral[600],
    marginTop: Spacing.sm,
    lineHeight: 18,
  },
  pushActionButton: {
    marginTop: Spacing.md,
    backgroundColor: Colors.primary[600],
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: Spacing.md,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  pushActionText: { ...Typography.label, color: Colors.white },
  menuSectionTitle: {
    ...Typography.caption,
    color: Colors.neutral[400],
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    gap: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[100],
    minHeight: 52,
  },
  menuItemText: { ...Typography.body, color: Colors.neutral[700], flex: 1 },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
    marginTop: Spacing.md,
    minHeight: 52,
  },
  logoutText: { ...Typography.body, color: Colors.status.error, fontWeight: "600" },
  version: {
    ...Typography.caption,
    color: Colors.neutral[300],
    textAlign: "center",
    marginTop: Spacing.xl,
  },
});
