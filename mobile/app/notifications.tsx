/**
 * MediCare Mobile — Notifications Screen (Phase 3)
 *
 * In-app notification history using the existing backend notification APIs.
 * Displays the authenticated user's notifications with read/unread indicators.
 *
 * Source of truth: the existing Notification table on the backend.
 * Does NOT create a second notification database.
 */

import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../constants/colors";
import { Typography } from "../constants/typography";
import { Spacing } from "../constants/spacing";
import { SafeHeader } from "../components/SafeHeader";
import { ErrorState } from "../components/ErrorState";
import { EmptyState } from "../components/EmptyState";
import { NotificationService } from "../services/notification-service";
import { useAuth } from "../context/auth-context";
import { useNotifications } from "../context/notification-context";
import type { Notification, NotificationType } from "../types";

const NOTIFICATION_ICONS: Record<NotificationType, keyof typeof Ionicons.glyphMap> = {
  MEDICINE_REMINDER: "medical-outline",
  MISSED_MEDICINE: "alert-circle-outline",
  CAREGIVER_ALERT: "people-outline",
  CONNECTION_REQUEST: "person-add-outline",
  SYSTEM: "information-circle-outline",
  PROMOTION: "megaphone-outline",
};

const NOTIFICATION_COLORS: Record<NotificationType, string> = {
  MEDICINE_REMINDER: Colors.primary[500],
  MISSED_MEDICINE: Colors.destructive[500],
  CAREGIVER_ALERT: Colors.warning[500],
  CONNECTION_REQUEST: Colors.secondary[500],
  SYSTEM: Colors.slate[500],
  PROMOTION: Colors.secondary[600],
};

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const {
    isRegistered,
    permissionStatus,
    registerPush,
    openNotificationSettings,
  } = useNotifications();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    setError(null);
    const result = await NotificationService.getAll(50);
    if (result.success && result.data) {
      setNotifications(result.data);
      setUnreadCount((result as unknown as { unreadCount: number }).unreadCount || 0);
    } else {
      setError(result.error || "Failed to load notifications.");
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = useCallback(
    async (id: string) => {
      await NotificationService.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    },
    []
  );

  const handleMarkAllRead = useCallback(async () => {
    await NotificationService.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, []);

  const handleNotificationPress = useCallback(
    (notification: Notification) => {
      // Mark as read on tap
      if (!notification.isRead) {
        handleMarkRead(notification.id);
      }

      // Navigate to schedule for medicine-related notifications
      if (
        notification.type === "MEDICINE_REMINDER" ||
        notification.type === "MISSED_MEDICINE"
      ) {
        router.push("/(tabs)/schedule");
      }
    },
    [handleMarkRead, router]
  );

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const renderNotification = ({ item }: { item: Notification }) => {
    const icon = NOTIFICATION_ICONS[item.type] || "notifications-outline";
    const color = NOTIFICATION_COLORS[item.type] || Colors.slate[500];

    return (
      <TouchableOpacity
        style={[styles.notificationCard, !item.isRead && styles.unreadCard]}
        onPress={() => handleNotificationPress(item)}
        activeOpacity={0.7}
      >
        <View style={[styles.iconContainer, { backgroundColor: color + "15" }]}>
          <Ionicons name={icon} size={22} color={color} />
        </View>
        <View style={styles.contentContainer}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.notificationTitle, !item.isRead && styles.unreadTitle]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            {!item.isRead && <View style={[styles.unreadDot, { backgroundColor: color }]} />}
          </View>
          <Text style={styles.notificationMessage} numberOfLines={2}>
            {item.message}
          </Text>
          <Text style={styles.notificationTime}>{formatTime(item.createdAt)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <SafeHeader title="Notifications" showBack />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primary[600]} />
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <SafeHeader title="Notifications" showBack />
        <ErrorState message={error} onRetry={fetchNotifications} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeHeader
        title="Notifications"
        showBack
        rightIcon={unreadCount > 0 ? "checkmark-done-outline" : undefined}
        onRightPress={unreadCount > 0 ? handleMarkAllRead : undefined}
      />

      {user?.role === "PATIENT" && !isRegistered && (
        <View style={styles.pushBanner}>
          <Ionicons
            name="notifications-off-outline"
            size={20}
            color={Colors.warning[700]}
          />
          <View style={styles.pushBannerContent}>
            <Text style={styles.pushBannerTitle}>Push alerts are not enabled</Text>
            <Text style={styles.pushBannerText}>
              {permissionStatus === "denied"
                ? "Open Android Settings → Apps → MediCare → Notifications to turn on reminders."
                : "Enable notifications to receive medicine reminders outside the app."}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.pushBannerButton}
            onPress={
              permissionStatus === "denied"
                ? openNotificationSettings
                : () => {
                    registerPush();
                  }
            }
          >
            <Text style={styles.pushBannerButtonText}>
              {permissionStatus === "denied" ? "Settings" : "Enable"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {notifications.length === 0 ? (
        <EmptyState
          icon="notifications-off-outline"
          title="No Notifications"
          message="You're all caught up! Notifications for your medicine reminders will appear here."
        />
      ) : (
        <FlatList
          data={notifications}
          renderItem={renderNotification}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: Spacing.lg,
            paddingBottom: insets.bottom + Spacing["3xl"],
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary[600]}
              colors={[Colors.primary[600]]}
            />
          }
          ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  notificationCard: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  unreadCard: {
    backgroundColor: Colors.primary[50],
    borderColor: Colors.primary[200],
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: Spacing.md,
  },
  contentContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  notificationTitle: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.medium,
    color: Colors.textPrimary,
    flex: 1,
  },
  unreadTitle: {
    fontWeight: "700",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  notificationMessage: {
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.regular,
    color: Colors.textSecondary,
    marginBottom: 4,
    lineHeight: 18,
  },
  notificationTime: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  pushBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.warning[50],
    borderColor: Colors.warning[200],
    borderWidth: 1,
    borderRadius: 12,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  pushBannerContent: {
    flex: 1,
  },
  pushBannerTitle: {
    ...Typography.label,
    color: Colors.warning[700],
  },
  pushBannerText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  pushBannerButton: {
    backgroundColor: Colors.primary[600],
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
    minHeight: 40,
    justifyContent: "center",
  },
  pushBannerButtonText: {
    ...Typography.label,
    color: Colors.white,
  },
});
