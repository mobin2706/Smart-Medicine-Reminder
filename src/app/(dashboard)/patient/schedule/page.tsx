"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { CalendarDays, Plus, Clock } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";
import { MedicineTypeIcon } from "@/components/medicine/medicine-type-icon";
import { DoseStatusBadge } from "@/components/medicine/dose-status-badge";
import { ReminderDialog } from "@/components/medicine/reminder-dialog";
import type { MedicineLogStatus, MedicineType } from "@prisma/client";

interface DoseLog {
  id: string;
  medicineId: string;
  scheduledTime: string;
  status: MedicineLogStatus;
  takenAt: string | null;
  snoozedUntil: string | null;
  medicine: {
    id: string;
    name: string;
    type: MedicineType;
    dosage: string;
    instructions: string | null;
    image: string | null;
  };
}

export default function TodaySchedulePage() {
  const [logs, setLogs] = useState<DoseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<DoseLog | null>(null);

  const fetchLogs = useCallback(async () => {
    try {
      const res = await fetch("/api/medicine-logs/today");
      const data = await res.json();
      if (data.success) {
        setLogs(data.data || []);
      }
    } catch {
      // Silent fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 60000);
    return () => clearInterval(interval);
  }, [fetchLogs]);

  async function handleDoseAction(
    logId: string,
    action: "taken" | "snooze" | "skip",
    duration?: number
  ) {
    const url =
      action === "snooze"
        ? `/api/medicine-logs/${logId}/snooze`
        : `/api/medicine-logs/${logId}/${action}`;

    const body =
      action === "snooze" ? JSON.stringify({ duration }) : undefined;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Action failed");
    await fetchLogs();
  }

  // Group by time period
  function getHour(scheduledTime: string): number {
    return new Date(scheduledTime).getHours();
  }

  const morning = logs.filter((l) => {
    const h = getHour(l.scheduledTime);
    return h >= 5 && h < 12;
  });
  const afternoon = logs.filter((l) => {
    const h = getHour(l.scheduledTime);
    return h >= 12 && h < 17;
  });
  const evening = logs.filter((l) => {
    const h = getHour(l.scheduledTime);
    return h >= 17 && h < 21;
  });
  const night = logs.filter((l) => {
    const h = getHour(l.scheduledTime);
    return h >= 21 || h < 5;
  });

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="Today's Schedule"
        description="Your scheduled doses for today with real-time status."
        icon={CalendarDays}
        action={
          <Link
            href="/patient/medicines/add"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold text-base hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all shadow-sm"
          >
            <Plus className="w-5 h-5" />
            Add Medicine
          </Link>
        }
      />

      {loading ? (
        <DashboardSkeleton />
      ) : logs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={CalendarDays}
            title="No doses scheduled for today"
            description="Add medicines and set up schedules to view your daily timeline here."
            action={
              <Link
                href="/patient/medicines/add"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold text-base hover:bg-primary-700 transition-all shadow-sm"
              >
                <Plus className="w-5 h-5" />
                Schedule Your First Medicine
              </Link>
            }
          />
        </div>
      ) : (
        <div className="space-y-8">
          {renderPeriod("Morning (5:00 AM – 11:59 AM)", morning)}
          {renderPeriod("Afternoon (12:00 PM – 4:59 PM)", afternoon)}
          {renderPeriod("Evening (5:00 PM – 8:59 PM)", evening)}
          {renderPeriod("Night (9:00 PM – 4:59 AM)", night)}
        </div>
      )}

      <ReminderDialog
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        log={selectedLog}
        onAction={handleDoseAction}
      />
    </div>
  );

  function renderPeriod(title: string, items: DoseLog[]) {
    if (items.length === 0) return null;

    return (
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-400 uppercase tracking-wider pl-1">
          {title}
        </h2>
        <div className="grid grid-cols-1 gap-3">
          {items.map((log) => {
            const isActionable =
              log.status === "PENDING" || log.status === "SNOOZED";
            const scheduledTime = new Date(
              log.scheduledTime
            ).toLocaleTimeString("en-US", {
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            });

            return (
              <div
                key={log.id}
                className={`bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4 card-hover ${
                  isActionable ? "cursor-pointer" : ""
                }`}
                onClick={() => isActionable && setSelectedLog(log)}
                role={isActionable ? "button" : undefined}
                tabIndex={isActionable ? 0 : undefined}
                onKeyDown={(e) => {
                  if (isActionable && (e.key === "Enter" || e.key === " ")) {
                    setSelectedLog(log);
                  }
                }}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <MedicineTypeIcon type={log.medicine.type} size="md" />
                  <div className="min-w-0">
                    <span className="text-base font-bold text-slate-800 truncate block">
                      {log.medicine.name}
                    </span>
                    <div className="flex items-center gap-2 text-sm text-slate-500 mt-0.5">
                      <span>{log.medicine.dosage}</span>
                      {log.medicine.instructions && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-slate-300" />
                          <span className="truncate">
                            {log.medicine.instructions}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 text-slate-600 border border-slate-200">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-semibold">{scheduledTime}</span>
                  </div>
                  <DoseStatusBadge
                    status={log.status}
                    takenAt={log.takenAt}
                    snoozedUntil={log.snoozedUntil}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
}
