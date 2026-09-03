"use client";

import { useState, useEffect, useCallback } from "react";
import { Bell, Check, CheckCheck, Pill, XCircle, Clock, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?limit=100");
      const data = await res.json();
      if (data.success) {
        setNotifications(data.data || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // Silent fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  async function handleMarkRead(id: string) {
    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: "PATCH",
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // Silent fail
    }
  }

  async function handleMarkAllRead() {
    try {
      setMarkingAllRead(true);
      const res = await fetch("/api/notifications/read-all", {
        method: "POST",
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, isRead: true }))
        );
        setUnreadCount(0);
      }
    } catch {
      // Silent fail
    } finally {
      setMarkingAllRead(false);
    }
  }

  function getNotificationIcon(type: string) {
    switch (type) {
      case "MEDICINE_REMINDER":
        return <Pill className="w-5 h-5 text-primary-600" />;
      case "MISSED_MEDICINE":
        return <XCircle className="w-5 h-5 text-destructive-600" />;
      default:
        return <Bell className="w-5 h-5 text-slate-500" />;
    }
  }

  function getNotificationBg(type: string, isRead: boolean) {
    if (isRead) return "bg-white";
    switch (type) {
      case "MEDICINE_REMINDER":
        return "bg-primary-50/30";
      case "MISSED_MEDICINE":
        return "bg-destructive-50/30";
      default:
        return "bg-slate-50";
    }
  }

  function formatTimeAgo(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMin / 60);

    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <PageHeader
        title="Notifications"
        description="Your medicine reminders and alerts."
        icon={Bell}
        action={
          unreadCount > 0 ? (
            <button
              onClick={handleMarkAllRead}
              disabled={markingAllRead}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all shadow-sm"
            >
              {markingAllRead ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCheck className="w-4 h-4" />
              )}
              Mark all as read
            </button>
          ) : null
        }
      />

      {/* Unread count */}
      {unreadCount > 0 && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-primary-50 border border-primary-100 rounded-xl text-sm font-semibold text-primary-700">
          <Bell className="w-4 h-4" />
          {unreadCount} unread notification{unreadCount > 1 ? "s" : ""}
        </div>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="When your medicines are due, you'll see reminders here. Add medicines and set schedules to get started."
          />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`flex items-start gap-4 p-4 transition-colors ${getNotificationBg(notif.type, notif.isRead)}`}
            >
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center shrink-0 shadow-sm">
                {getNotificationIcon(notif.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-bold ${
                        notif.isRead ? "text-slate-600" : "text-slate-900"
                      }`}
                    >
                      {notif.title}
                    </p>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {notif.message}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-slate-400 font-semibold whitespace-nowrap">
                      {formatTimeAgo(notif.createdAt)}
                    </span>
                    {!notif.isRead && (
                      <button
                        onClick={() => handleMarkRead(notif.id)}
                        className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-400 hover:text-primary-600 transition-colors"
                        aria-label="Mark as read"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Unread indicator */}
                {!notif.isRead && (
                  <div className="w-2 h-2 rounded-full bg-primary-500 absolute top-4 left-2" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
