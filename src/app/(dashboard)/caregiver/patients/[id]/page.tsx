"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  User,
  Pill,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  TrendingUp,
  Eye,
  AlertTriangle,
  SkipForward,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";
import { DoseStatusBadge } from "@/components/medicine/dose-status-badge";
import { MedicineTypeIcon } from "@/components/medicine/medicine-type-icon";
import type { MedicineType, MedicineLogStatus } from "@prisma/client";

interface PatientDetail {
  patient: {
    id: string;
    name: string;
    email: string;
    profileImage: string | null;
  };
  connection: {
    id: string;
    relationship: string | null;
    connectedAt: string | null;
  };
  today: {
    total: number;
    taken: number;
    missed: number;
    pending: number;
    completionRate: number | null;
    logs: Array<{
      id: string;
      status: MedicineLogStatus;
      scheduledTime: string;
      takenAt: string | null;
      snoozedUntil: string | null;
      medicine: {
        id: string;
        name: string;
        type: MedicineType;
        dosage: string;
      };
    }>;
  };
  week: {
    taken: number;
    missed: number;
    skipped: number;
    completionRate: number | null;
  };
  medicines: Array<{
    id: string;
    name: string;
    type: MedicineType;
    dosage: string;
    frequency: string;
    instructions: string | null;
    isActive: boolean;
    schedules: Array<{
      reminderTime: string;
      dayOfWeek: number | null;
      isActive: boolean;
    }>;
  }>;
}

export default function CaregiverPatientDetailPage() {
  const params = useParams();
  const patientId = params.id as string;
  const [data, setData] = useState<PatientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/caregiver/patients/${patientId}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        setError(json.error || "Access denied");
      }
    } catch {
      setError("Failed to load patient data");
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60_000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) return <DashboardSkeleton />;

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto">
        <EmptyState
          icon={AlertTriangle}
          title="Cannot view this patient"
          description={error || "No active connection to this patient."}
          action={
            <Link
              href="/caregiver/patients"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-secondary-600 text-white font-semibold text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Patients
            </Link>
          }
        />
      </div>
    );
  }

  const todayRate = data.today.completionRate;
  const weekRate = data.week.completionRate;

  // Group today's logs by time period
  const morningLogs = data.today.logs.filter((l) => {
    const h = new Date(l.scheduledTime).getHours();
    return h >= 5 && h < 12;
  });
  const afternoonLogs = data.today.logs.filter((l) => {
    const h = new Date(l.scheduledTime).getHours();
    return h >= 12 && h < 17;
  });
  const eveningLogs = data.today.logs.filter((l) => {
    const h = new Date(l.scheduledTime).getHours();
    return h >= 17 && h < 21;
  });
  const nightLogs = data.today.logs.filter((l) => {
    const h = new Date(l.scheduledTime).getHours();
    return h >= 21 || h < 5;
  });

  const periods = [
    { label: "Morning", logs: morningLogs, icon: "🌅" },
    { label: "Afternoon", logs: afternoonLogs, icon: "☀️" },
    { label: "Evening", logs: eveningLogs, icon: "🌆" },
    { label: "Night", logs: nightLogs, icon: "🌙" },
  ].filter((p) => p.logs.length > 0);

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fade-in">
      {/* Back Button */}
      <Link
        href="/caregiver/patients"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Patients
      </Link>

      {/* Patient Header */}
      <div className="bg-gradient-to-r from-secondary-50 to-secondary-100 rounded-2xl p-6 border border-secondary-200">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-secondary-200 flex items-center justify-center text-secondary-700 font-bold text-2xl">
            {data.patient.name.charAt(0)}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {data.patient.name}
            </h1>
            <p className="text-sm text-slate-600">
              {data.connection.relationship || "Patient"} · Connected{" "}
              {data.connection.connectedAt
                ? new Date(data.connection.connectedAt).toLocaleDateString(
                    "en-US",
                    { month: "short", day: "numeric", year: "numeric" }
                  )
                : ""}
            </p>
            <div className="flex items-center gap-1 mt-1">
              <Eye className="w-3 h-3 text-slate-400" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                View Only
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Today's Rate"
          value={todayRate !== null ? `${todayRate}%` : "–"}
          icon={TrendingUp}
          color="primary"
        />
        <StatCard
          label="Taken"
          value={data.today.taken}
          icon={CheckCircle2}
          color="secondary"
        />
        <StatCard
          label="Missed"
          value={data.today.missed}
          icon={XCircle}
          color="destructive"
        />
        <StatCard
          label="7-Day Rate"
          value={weekRate !== null ? `${weekRate}%` : "–"}
          icon={TrendingUp}
          color="warning"
        />
      </div>

      {/* 7-day insight */}
      {data.week.missed > 0 && (
        <div className="bg-destructive-50 border border-destructive-200 rounded-xl p-4 flex items-center gap-3">
          <XCircle className="w-5 h-5 text-destructive-500 shrink-0" />
          <p className="text-sm text-destructive-700 font-semibold">
            {data.patient.name.split(" ")[0]} has {data.week.missed} missed
            dose{data.week.missed !== 1 ? "s" : ""} and{" "}
            {data.week.skipped} skipped dose
            {data.week.skipped !== 1 ? "s" : ""} in the last 7 days.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Schedule */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <CalendarDays className="w-4 h-4" />
              Today&apos;s Schedule
            </h2>

            {data.today.logs.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No doses scheduled today"
                description="This patient has no scheduled medicines for today."
              />
            ) : (
              <div className="space-y-4">
                {periods.map((period) => (
                  <div key={period.label}>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <span>{period.icon}</span> {period.label}
                    </h3>
                    <div className="space-y-2">
                      {period.logs.map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <MedicineTypeIcon
                              type={log.medicine.type}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-800 truncate">
                                {log.medicine.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {log.medicine.dosage}
                              </p>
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
                              status={log.status}
                              takenAt={log.takenAt}
                              snoozedUntil={log.snoozedUntil}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Medicines */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Pill className="w-4 h-4" />
              Medicines ({data.medicines.length})
            </h2>

            <div className="space-y-3">
              {data.medicines.map((med) => (
                <div
                  key={med.id}
                  className={`p-3 rounded-xl border ${
                    med.isActive
                      ? "border-slate-100 bg-slate-50"
                      : "border-slate-100 bg-slate-50 opacity-60"
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <MedicineTypeIcon type={med.type} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">
                        {med.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {med.dosage} · {med.frequency}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {med.schedules.map((s, i) => (
                      <span
                        key={i}
                        className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md"
                      >
                        {formatTime(s.reminderTime)}
                      </span>
                    ))}
                    {!med.isActive && (
                      <span className="text-[10px] font-bold text-warning-600 bg-warning-50 px-2 py-0.5 rounded-md">
                        Paused
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Eye className="w-3 h-3" />
                View Only — Medicines are managed by the patient
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const displayH = h % 12 || 12;
  return `${displayH}:${m.toString().padStart(2, "0")} ${period}`;
}
