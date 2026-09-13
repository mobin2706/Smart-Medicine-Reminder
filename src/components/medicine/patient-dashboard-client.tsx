"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Pill,
  CalendarDays,
  Clock,
  Plus,
  ArrowRight,
  Activity,
  CheckCircle2,
  XCircle,
  SkipForward,
  TrendingUp,
  Bell,
} from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { MedicineTypeIcon } from "@/components/medicine/medicine-type-icon";
import { DoseStatusBadge } from "@/components/medicine/dose-status-badge";
import { ReminderDialog } from "@/components/medicine/reminder-dialog";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";
import { PromotionCard } from "@/components/promotions/promotion-card";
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

interface PromotionData {
  id: string;
  title: string;
  description: string | null;
  companyName: string;
  medicineName: string | null;
  imageUrl: string | null;
  label: string;
}

interface DashboardClientProps {
  userName: string;
  greeting: string;
  activeMedicineCount: number;
}

export default function PatientDashboardClient({
  userName,
  greeting,
  activeMedicineCount,
}: DashboardClientProps) {
  const [logs, setLogs] = useState<DoseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<DoseLog | null>(null);
  const [promotions, setPromotions] = useState<PromotionData[]>([]);

  const firstName = userName.split(" ")[0];

  const fetchLogs = useCallback(async () => {
    try {
      const res = await fetch("/api/medicine-logs/today");
      const data = await res.json();
      if (data.success) {
        setLogs(data.data || []);
      }
    } catch {
      // Silent fail — dashboard will show empty
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPromotions = useCallback(async () => {
    try {
      const res = await fetch("/api/promotions");
      const data = await res.json();
      if (data.success) {
        setPromotions(data.data || []);
      }
    } catch {
      // Silent fail — promotions are non-critical
    }
  }, []);

  useEffect(() => {
    fetchLogs();
    fetchPromotions();
    const interval = setInterval(fetchLogs, 60000);
    return () => clearInterval(interval);
  }, [fetchLogs, fetchPromotions]);

  // ─── Stats Calculation ───
  const totalScheduled = logs.length;
  const taken = logs.filter((l) => l.status === "TAKEN").length;
  const missed = logs.filter((l) => l.status === "MISSED").length;
  const skipped = logs.filter((l) => l.status === "SKIPPED").length;
  const pending = logs.filter(
    (l) => l.status === "PENDING" || l.status === "SNOOZED"
  ).length;

  // Completion rate: TAKEN / (TAKEN + MISSED) — only finalized
  const finalized = taken + missed;
  const completionRate = finalized > 0 ? Math.round((taken / finalized) * 100) : null;

  // Next pending dose
  const pendingLogs = logs.filter(
    (l) => l.status === "PENDING" || l.status === "SNOOZED"
  );
  const nextDose = pendingLogs[0] || null;

  const hasMedicines = activeMedicineCount > 0 || logs.length > 0;

  // ─── Dose Actions ───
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

    // Refresh logs
    await fetchLogs();
  }

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary-600 via-primary-700 to-primary-800 rounded-2xl p-6 lg:p-8 text-white relative overflow-hidden shadow-sm">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-white/5 -translate-y-1/4 translate-x-1/4" />
        <div className="absolute bottom-0 left-1/2 w-32 h-32 rounded-full bg-white/5 translate-y-1/2" />
        <div className="relative z-10">
          <p className="text-primary-100 text-sm font-semibold mb-1">
            {greeting}
          </p>
          <h1 className="text-2xl lg:text-3xl font-extrabold mb-2 tracking-tight">
            Welcome, {firstName}! 👋
          </h1>
          <p className="text-primary-200 text-base max-w-lg">
            {totalScheduled > 0
              ? `You have ${totalScheduled} dose${totalScheduled > 1 ? "s" : ""} scheduled for today. Stay on track!`
              : "No doses scheduled for today. Enjoy your day!"}
          </p>
        </div>
      </div>

      {!hasMedicines ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={Pill}
            title="Keep track of your medicines"
            description="Add your daily or weekly medicines here. Set customized times, dosage options, and instructions. Your schedule will automatically calculate daily."
            action={
              <Link
                href="/patient/medicines/add"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-primary-600 text-white font-semibold text-base hover:bg-primary-700 transition-all shadow-sm"
              >
                <Plus className="w-5 h-5" />
                Add Your First Medicine
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard
              label="Today's Doses"
              value={totalScheduled}
              icon={CalendarDays}
              color="primary"
            />
            <StatCard
              label="Taken"
              value={taken}
              icon={CheckCircle2}
              color="secondary"
            />
            <StatCard
              label="Pending"
              value={pending}
              icon={Clock}
              color="warning"
            />
            <StatCard
              label="Missed"
              value={missed}
              icon={XCircle}
              color="destructive"
            />
          </div>

          {/* Completion Rate + Skipped */}
          {(completionRate !== null || skipped > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {completionRate !== null && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-success-50 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-7 h-7 text-success-600" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Completion Rate
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {completionRate}%
                    </p>
                    <p className="text-xs text-slate-500">
                      {taken} taken / {finalized} finalized
                    </p>
                  </div>
                </div>
              )}
              {skipped > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center shrink-0">
                    <SkipForward className="w-7 h-7 text-slate-500" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Skipped Today
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {skipped}
                    </p>
                    <p className="text-xs text-slate-500">
                      Not counted in completion rate
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Next Dose + Timeline */}
            <div className="lg:col-span-2 space-y-6">
              {/* Next Dose */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-400 uppercase tracking-wider mb-4 pl-1">
                  Next Pending Dose
                </h2>

                {nextDose ? (
                  <button
                    onClick={() => setSelectedLog(nextDose)}
                    className="w-full flex items-center justify-between gap-4 p-4 bg-primary-50/50 rounded-2xl border border-primary-100 hover:border-primary-300 transition-all text-left"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <MedicineTypeIcon type={nextDose.medicine.type as any} size="md" />
                      <div className="min-w-0">
                        <span className="text-base font-bold text-slate-800 truncate block">
                          {nextDose.medicine.name}
                        </span>
                        <span className="text-sm text-slate-500 font-semibold">
                          {nextDose.medicine.dosage}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <DoseStatusBadge
                        status={nextDose.status as any}
                        snoozedUntil={nextDose.snoozedUntil}
                      />
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-primary-700 border border-primary-200 shadow-sm">
                        <Clock className="w-4 h-4 text-primary-600" />
                        <span className="text-sm font-bold">
                          {new Date(nextDose.scheduledTime).toLocaleTimeString(
                            "en-US",
                            {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            }
                          )}
                        </span>
                      </div>
                    </div>
                  </button>
                ) : (
                  <div className="text-center py-6 text-slate-500 text-sm bg-slate-50 rounded-xl border border-slate-100">
                    {taken + missed + skipped > 0
                      ? "All doses for today have been resolved. Great job!"
                      : "No pending doses right now."}
                  </div>
                )}
              </div>

              {/* Today's Doses Timeline */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="flex items-center justify-between p-5 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center">
                      <Activity className="w-5 h-5 text-slate-500" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">
                      Today&apos;s Doses
                    </h3>
                  </div>
                  <Link
                    href="/patient/schedule"
                    className="text-sm text-primary-600 font-semibold hover:text-primary-700 flex items-center gap-1 min-h-0"
                  >
                    Full Schedule
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                {logs.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-sm">
                    No doses scheduled for today.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {logs.slice(0, 6).map((log) => (
                      <button
                        key={log.id}
                        onClick={() => {
                          if (
                            log.status === "PENDING" ||
                            log.status === "SNOOZED"
                          ) {
                            setSelectedLog(log);
                          }
                        }}
                        className={`w-full p-4 flex items-center justify-between gap-4 transition-colors text-left ${
                          log.status === "PENDING" || log.status === "SNOOZED"
                            ? "hover:bg-slate-50/50 cursor-pointer"
                            : "cursor-default"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <MedicineTypeIcon
                            type={log.medicine.type as any}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <span className="text-sm font-bold text-slate-800 truncate block">
                              {log.medicine.name}
                            </span>
                            <span className="text-xs text-slate-500">
                              {log.medicine.dosage}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="text-xs font-semibold text-slate-600 px-2 py-1 bg-slate-100 rounded-lg">
                            {new Date(log.scheduledTime).toLocaleTimeString(
                              "en-US",
                              {
                                hour: "numeric",
                                minute: "2-digit",
                                hour12: true,
                              }
                            )}
                          </span>
                          <DoseStatusBadge
                            status={log.status as any}
                            takenAt={log.takenAt}
                            snoozedUntil={log.snoozedUntil}
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Quick Actions + Promotions */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider pl-1">
                  Quick Actions
                </h3>
                <div className="grid grid-cols-1 gap-2.5">
                  <Link
                    href="/patient/medicines/add"
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-primary-300 hover:bg-primary-50/30 transition-all font-semibold text-sm text-slate-700 hover:text-primary-700"
                  >
                    <span>Add New Medicine</span>
                    <Plus className="w-4 h-4 text-slate-400" />
                  </Link>
                  <Link
                    href="/patient/medicines"
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-primary-300 hover:bg-primary-50/30 transition-all font-semibold text-sm text-slate-700 hover:text-primary-700"
                  >
                    <span>View All Medicines</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </Link>
                  <Link
                    href="/patient/schedule"
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-primary-300 hover:bg-primary-50/30 transition-all font-semibold text-sm text-slate-700 hover:text-primary-700"
                  >
                    <span>Today&apos;s Schedule</span>
                    <CalendarDays className="w-4 h-4 text-slate-400" />
                  </Link>
                  <Link
                    href="/patient/notifications"
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-primary-300 hover:bg-primary-50/30 transition-all font-semibold text-sm text-slate-700 hover:text-primary-700"
                  >
                    <span>Notifications</span>
                    <Bell className="w-4 h-4 text-slate-400" />
                  </Link>
                  <Link
                    href="/patient/progress"
                    className="flex items-center justify-between p-3.5 rounded-xl border border-primary-200 bg-primary-50/30 hover:bg-primary-50 transition-all font-semibold text-sm text-primary-700"
                  >
                    <span>View Progress</span>
                    <TrendingUp className="w-4 h-4 text-primary-500" />
                  </Link>
                </div>
              </div>

              {/* Promotions — secondary, clearly labeled */}
              {promotions.length > 0 && (
                <div className="space-y-3">
                  {promotions.map((promo) => (
                    <PromotionCard
                      key={promo.id}
                      title={promo.title}
                      description={promo.description}
                      companyName={promo.companyName}
                      medicineName={promo.medicineName}
                      imageUrl={promo.imageUrl}
                      label={promo.label}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Reminder Dialog */}
      <ReminderDialog
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        log={selectedLog}
        onAction={handleDoseAction}
      />
    </div>
  );
}
