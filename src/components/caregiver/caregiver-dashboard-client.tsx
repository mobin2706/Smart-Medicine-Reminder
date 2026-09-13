"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  UserPlus,
  Bell,
  TrendingUp,
  Heart,
  Eye,
} from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";

interface PatientData {
  connectionId: string;
  relationship: string | null;
  connectedAt: string | null;
  patient: {
    id: string;
    name: string;
    email: string;
    profileImage: string | null;
  };
  today: {
    total: number;
    taken: number;
    missed: number;
    pending: number;
    skipped: number;
    completionRate: number | null;
  };
  recentMissed7d: number;
  needsAttention: boolean;
}

interface Props {
  userName: string;
  greeting: string;
}

export function CaregiverDashboardClient({ userName, greeting }: Props) {
  const [patients, setPatients] = useState<PatientData[]>([]);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState<
    Array<{
      id: string;
      title: string;
      message: string;
      createdAt: string;
      isRead: boolean;
      acknowledgedAt: string | null;
    }>
  >([]);

  const fetchData = useCallback(async () => {
    try {
      const [patientsRes, alertsRes] = await Promise.all([
        fetch("/api/caregiver/patients"),
        fetch("/api/notifications?limit=5"),
      ]);

      const patientsJson = await patientsRes.json();
      if (patientsJson.success) {
        setPatients(patientsJson.data);
      }

      const alertsJson = await alertsRes.json();
      if (alertsJson.success) {
        setAlerts(
          alertsJson.data.filter(
            (n: { type: string }) => n.type === "CAREGIVER_ALERT"
          )
        );
      }
    } catch (err) {
      console.error("Failed to load dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60_000);
    return () => clearInterval(interval);
  }, [fetchData]);

  async function acknowledgeAlert(id: string) {
    try {
      await fetch(`/api/caregiver/notifications/${id}/acknowledge`, {
        method: "POST",
      });
      fetchData();
    } catch (err) {
      console.error("Acknowledge failed:", err);
    }
  }

  if (loading) return <DashboardSkeleton />;

  const needAttention = patients.filter((p) => p.needsAttention);
  const onTrack = patients.filter((p) => !p.needsAttention);
  const totalMissedToday = patients.reduce(
    (sum, p) => sum + p.today.missed,
    0
  );
  const unackAlerts = alerts.filter((a) => !a.acknowledgedAt);

  return (
    <div className="animate-fade-in space-y-6">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-secondary-600 via-secondary-700 to-secondary-800 rounded-2xl p-6 lg:p-8 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-white/5 -translate-y-1/4 translate-x-1/4" />
        <div className="absolute bottom-0 left-1/2 w-32 h-32 rounded-full bg-white/5 translate-y-1/2" />
        <div className="relative z-10">
          <p className="text-secondary-100 text-base mb-1">{greeting}</p>
          <h1 className="text-2xl lg:text-3xl font-bold mb-2">
            Welcome back, {userName}! 🩺
          </h1>
          <p className="text-secondary-200 text-base max-w-lg">
            Monitor your patients&apos; medicine adherence and stay
            informed about missed doses.
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <StatCard
          label="Connected Patients"
          value={patients.length}
          icon={Users}
          color="primary"
        />
        <StatCard
          label="On Track"
          value={onTrack.length}
          icon={CheckCircle2}
          color="secondary"
        />
        <StatCard
          label="Need Attention"
          value={needAttention.length}
          icon={AlertTriangle}
          color="warning"
        />
        <StatCard
          label="Missed Today"
          value={totalMissedToday}
          icon={XCircle}
          color="destructive"
        />
      </div>

      {patients.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={Users}
            title="No patients connected yet"
            description="Ask your patient to generate an invitation code from their Caregivers page, then enter it here to connect."
            action={
              <Link
                href="/caregiver/patients"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-secondary-600 text-white font-semibold text-base hover:bg-secondary-700 transition-all shadow-sm"
              >
                <UserPlus className="w-5 h-5" />
                Connect a Patient
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Patients */}
          <div className="lg:col-span-2 space-y-4">
            {/* Attention Required */}
            {needAttention.length > 0 && (
              <div className="bg-white rounded-2xl border border-warning-200 p-5 shadow-sm">
                <h2 className="text-sm font-bold text-warning-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Attention Required
                </h2>
                <div className="space-y-3">
                  {needAttention.map((p) => (
                    <PatientCard key={p.connectionId} data={p} urgent />
                  ))}
                </div>
              </div>
            )}

            {/* All Patients */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Connected Patients
                </h2>
                <Link
                  href="/caregiver/patients"
                  className="text-sm text-primary-600 font-semibold hover:text-primary-700 flex items-center gap-1"
                >
                  View All
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="space-y-3">
                {patients.map((p) => (
                  <PatientCard key={p.connectionId} data={p} />
                ))}
              </div>
            </div>
          </div>

          {/* Right: Alerts + Quick Actions */}
          <div className="space-y-4">
            {/* Recent Alerts */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                  Recent Alerts
                </h2>
                <Link
                  href="/caregiver/alerts"
                  className="text-xs text-primary-600 font-semibold hover:text-primary-700"
                >
                  View All
                </Link>
              </div>

              {unackAlerts.length === 0 ? (
                <div className="text-center py-6">
                  <Heart className="w-8 h-8 text-success-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-success-700">
                    All clear!
                  </p>
                  <p className="text-xs text-slate-500">
                    No unacknowledged alerts.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {unackAlerts.slice(0, 5).map((alert) => (
                    <div
                      key={alert.id}
                      className="p-3 bg-destructive-50 rounded-xl border border-destructive-100"
                    >
                      <p className="text-xs font-semibold text-destructive-700 mb-1">
                        {alert.message}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-500">
                          {timeAgo(alert.createdAt)}
                        </span>
                        <button
                          onClick={() => acknowledgeAlert(alert.id)}
                          className="text-[10px] font-bold text-primary-600 hover:text-primary-700"
                        >
                          Acknowledge
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                Quick Actions
              </h3>
              <div className="grid grid-cols-1 gap-2.5">
                <Link
                  href="/caregiver/patients"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-secondary-300 hover:bg-secondary-50/30 transition-all font-semibold text-sm text-slate-700 hover:text-secondary-700"
                >
                  <span>View Patients</span>
                  <Eye className="w-4 h-4 text-slate-400" />
                </Link>
                <Link
                  href="/caregiver/alerts"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-secondary-300 hover:bg-secondary-50/30 transition-all font-semibold text-sm text-slate-700 hover:text-secondary-700"
                >
                  <span>All Alerts</span>
                  <AlertTriangle className="w-4 h-4 text-slate-400" />
                </Link>
                <Link
                  href="/caregiver/notifications"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-secondary-300 hover:bg-secondary-50/30 transition-all font-semibold text-sm text-slate-700 hover:text-secondary-700"
                >
                  <span>Notifications</span>
                  <Bell className="w-4 h-4 text-slate-400" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PatientCard({
  data,
  urgent,
}: {
  data: PatientData;
  urgent?: boolean;
}) {
  const rate = data.today.completionRate;
  const rateColor =
    rate === null
      ? "text-slate-400"
      : rate >= 80
        ? "text-success-700"
        : rate >= 50
          ? "text-warning-700"
          : "text-destructive-700";

  return (
    <Link
      href={`/caregiver/patients/${data.patient.id}`}
      className={`block p-4 rounded-xl border transition-all card-hover ${
        urgent
          ? "border-warning-200 bg-warning-50/50"
          : "border-slate-100 bg-slate-50"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
              urgent
                ? "bg-warning-200 text-warning-800"
                : "bg-secondary-100 text-secondary-700"
            }`}
          >
            {data.patient.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-800 truncate">
              {data.patient.name}
            </p>
            <p className="text-xs text-slate-500">
              {data.relationship || "Patient"}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className={`text-lg font-extrabold ${rateColor}`}>
            {rate !== null ? `${rate}%` : "–"}
          </p>
          <p className="text-[10px] text-slate-500 uppercase font-bold">
            Today
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 mt-3">
        <MiniStat
          label="Taken"
          value={data.today.taken}
          color="text-success-600"
        />
        <MiniStat
          label="Missed"
          value={data.today.missed}
          color="text-destructive-600"
        />
        <MiniStat
          label="Pending"
          value={data.today.pending}
          color="text-warning-600"
        />
        <MiniStat
          label="7d Missed"
          value={data.recentMissed7d}
          color="text-slate-600"
        />
      </div>
    </Link>
  );
}

function MiniStat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="text-center">
      <p className={`text-sm font-bold ${color}`}>{value}</p>
      <p className="text-[9px] font-bold text-slate-400 uppercase">{label}</p>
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
