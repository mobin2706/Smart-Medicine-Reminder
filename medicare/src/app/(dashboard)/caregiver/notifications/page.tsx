"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Users,
  Clock,
  CheckCheck,
  Info,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  acknowledgedAt: string | null;
  createdAt: string;
}

const TYPE_CONFIG: Record<
  string,
  { icon: typeof Bell; color: string; bg: string }
> = {
  CAREGIVER_ALERT: {
    icon: AlertTriangle,
    color: "text-destructive-500",
    bg: "bg-destructive-50",
  },
  CONNECTION_REQUEST: {
    icon: Users,
    color: "text-secondary-500",
    bg: "bg-secondary-50",
  },
  MISSED_MEDICINE: {
    icon: AlertTriangle,
    color: "text-warning-500",
    bg: "bg-warning-50",
  },
  SYSTEM: {
    icon: Info,
    color: "text-primary-500",
    bg: "bg-primary-50",
  },
};

export default function CaregiverNotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      const json = await res.json();
      if (json.success) setNotifications(json.data);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  async function markRead(id: string) {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      fetchNotifications();
    } catch (err) {
      console.error("Mark read failed:", err);
    }
  }

  async function markAllRead() {
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
      fetchNotifications();
    } catch (err) {
      console.error("Mark all read failed:", err);
    }
  }

  if (loading) return <DashboardSkeleton />;

  const unread = notifications.filter((n) => !n.isRead);

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <PageHeader
          title="Notifications"
          description="All notifications including missed dose alerts, connection requests, and system updates."
          icon={Bell}
        />
        {unread.length > 0 && (
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shrink-0"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={Bell}
            title="No notifications"
            description="You'll receive notifications here when important events occur."
          />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {notifications.map((notif, i) => {
            const config = TYPE_CONFIG[notif.type] || TYPE_CONFIG.SYSTEM;
            const Icon = config.icon;

            return (
              <div
                key={notif.id}
                className={`p-4 flex items-start gap-3 transition-colors ${
                  i !== 0 ? "border-t border-slate-100" : ""
                } ${notif.isRead ? "bg-white" : "bg-primary-50/30"}`}
              >
                <div
                  className={`w-9 h-9 rounded-xl ${config.bg} flex items-center justify-center shrink-0 mt-0.5`}
                >
                  <Icon className={`w-4 h-4 ${config.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className={`text-sm ${
                          notif.isRead
                            ? "text-slate-600"
                            : "font-bold text-slate-800"
                        }`}
                      >
                        {notif.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {notif.message}
                      </p>
                    </div>
                    {!notif.isRead && (
                      <button
                        onClick={() => markRead(notif.id)}
                        className="text-xs font-semibold text-primary-600 hover:text-primary-700 shrink-0"
                      >
                        Read
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {timeAgo(notif.createdAt)}
                    </span>
                    {notif.acknowledgedAt && (
                      <span className="text-[10px] text-success-500 flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3 h-3" />
                        Acknowledged
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
