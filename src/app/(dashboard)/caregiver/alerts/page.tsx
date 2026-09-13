"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Heart,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";

interface Alert {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  acknowledgedAt: string | null;
  createdAt: string;
  type: string;
}

export default function CaregiverAlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      const json = await res.json();
      if (json.success) {
        setAlerts(
          json.data.filter(
            (n: Alert) =>
              n.type === "CAREGIVER_ALERT" || n.type === "MISSED_MEDICINE"
          )
        );
      }
    } catch (err) {
      console.error("Failed to load alerts:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  async function acknowledgeAlert(id: string) {
    try {
      await fetch(`/api/caregiver/notifications/${id}/acknowledge`, {
        method: "POST",
      });
      fetchAlerts();
    } catch (err) {
      console.error("Acknowledge failed:", err);
    }
  }

  async function markRead(id: string) {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      fetchAlerts();
    } catch (err) {
      console.error("Mark read failed:", err);
    }
  }

  if (loading) return <DashboardSkeleton />;

  const unacknowledged = alerts.filter((a) => !a.acknowledgedAt);
  const acknowledged = alerts.filter((a) => a.acknowledgedAt);

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      <PageHeader
        title="Alerts"
        description="Missed dose alerts for your connected patients. Acknowledge alerts to mark them as reviewed."
        icon={AlertTriangle}
      />

      {alerts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={Heart}
            title="You're all caught up!"
            description="No missed dose alerts. Your connected patients are on track."
          />
        </div>
      ) : (
        <>
          {/* Unacknowledged */}
          {unacknowledged.length > 0 && (
            <div className="bg-white rounded-2xl border border-warning-200 p-5 shadow-sm">
              <h2 className="text-sm font-bold text-warning-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Needs Acknowledgement ({unacknowledged.length})
              </h2>
              <div className="space-y-3">
                {unacknowledged.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-xl border transition-all ${
                      alert.isRead
                        ? "border-slate-200 bg-slate-50"
                        : "border-destructive-200 bg-destructive-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-destructive-100 flex items-center justify-center shrink-0 mt-0.5">
                          <XCircle className="w-5 h-5 text-destructive-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-800">
                            {alert.title}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {alert.message}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {timeAgo(alert.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0">
                        <button
                          onClick={() => acknowledgeAlert(alert.id)}
                          className="px-3 py-2 rounded-xl bg-secondary-600 text-white text-xs font-semibold hover:bg-secondary-700 transition-colors"
                        >
                          Acknowledge
                        </button>
                        {!alert.isRead && (
                          <button
                            onClick={() => markRead(alert.id)}
                            className="px-3 py-1.5 rounded-lg text-[10px] font-semibold text-slate-500 hover:text-slate-700 transition-colors"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Acknowledged */}
          {acknowledged.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success-500" />
                Acknowledged ({acknowledged.length})
              </h2>
              <div className="space-y-2">
                {acknowledged.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-3 rounded-xl border border-slate-100 bg-slate-50 opacity-75"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-success-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-600 truncate">
                            {alert.message}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Acknowledged{" "}
                            {new Date(alert.acknowledgedAt!).toLocaleString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                hour: "numeric",
                                minute: "2-digit",
                              }
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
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
