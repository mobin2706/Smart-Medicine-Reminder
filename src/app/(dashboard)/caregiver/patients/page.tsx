"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  Eye,
  CalendarDays,
  TrendingUp,
  Unlink,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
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

export default function CaregiverPatientsPage() {
  const [patients, setPatients] = useState<PatientData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConnect, setShowConnect] = useState(false);
  const [code, setCode] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState("");
  const [connectSuccess, setConnectSuccess] = useState("");

  const fetchPatients = useCallback(async () => {
    try {
      const res = await fetch("/api/caregiver/patients");
      const json = await res.json();
      if (json.success) setPatients(json.data);
    } catch (err) {
      console.error("Failed to load patients:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  async function handleConnect() {
    if (!code.trim()) return;
    setConnecting(true);
    setConnectError("");
    setConnectSuccess("");

    try {
      const res = await fetch("/api/caregiver/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const json = await res.json();

      if (json.success) {
        setConnectSuccess(
          `Connection request sent to ${json.data.patientName}! They need to accept your request.`
        );
        setCode("");
        fetchPatients();
      } else {
        setConnectError(json.error || "Failed to connect");
      }
    } catch {
      setConnectError("Network error");
    } finally {
      setConnecting(false);
    }
  }

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <PageHeader
          title="Connected Patients"
          description="Monitor your patients' medicine schedules and adherence."
          icon={Users}
        />
        <button
          onClick={() => setShowConnect(!showConnect)}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-secondary-600 text-white font-semibold text-sm hover:bg-secondary-700 transition-all shadow-sm shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          Connect Patient
        </button>
      </div>

      {/* Connect Dialog */}
      {showConnect && (
        <div className="bg-secondary-50 border-2 border-secondary-200 rounded-2xl p-6 animate-fade-in">
          <h3 className="text-base font-bold text-secondary-800 mb-2">
            Enter Invitation Code
          </h3>
          <p className="text-sm text-secondary-700 mb-4">
            Ask your patient to generate an invitation code from their
            &quot;My Caregivers&quot; page and share it with you.
          </p>
          <div className="flex gap-3">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="MED-XXXXXX"
              className="flex-1 px-4 py-3 rounded-xl border border-secondary-200 bg-white text-sm font-mono font-bold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-secondary-500"
              maxLength={12}
            />
            <button
              onClick={handleConnect}
              disabled={connecting || !code.trim()}
              className="px-6 py-3 rounded-xl bg-secondary-600 text-white font-semibold text-sm hover:bg-secondary-700 transition-colors disabled:opacity-50"
            >
              {connecting ? "Connecting..." : "Connect"}
            </button>
          </div>
          {connectError && (
            <p className="text-sm text-destructive-600 font-semibold mt-3">
              {connectError}
            </p>
          )}
          {connectSuccess && (
            <p className="text-sm text-success-600 font-semibold mt-3">
              {connectSuccess}
            </p>
          )}
        </div>
      )}

      {patients.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={Users}
            title="No patients connected yet"
            description="Get an invitation code from your patient and enter it above to start monitoring their medicine schedule."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {patients.map((p) => {
            const rate = p.today.completionRate;
            const rateColor =
              rate === null
                ? "text-slate-400"
                : rate >= 80
                  ? "text-success-700"
                  : rate >= 50
                    ? "text-warning-700"
                    : "text-destructive-700";

            return (
              <div
                key={p.connectionId}
                className={`bg-white rounded-2xl border p-5 shadow-sm ${
                  p.needsAttention
                    ? "border-warning-200"
                    : "border-slate-200"
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-base ${
                        p.needsAttention
                          ? "bg-warning-100 text-warning-800"
                          : "bg-secondary-100 text-secondary-700"
                      }`}
                    >
                      {p.patient.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-base font-bold text-slate-800">
                        {p.patient.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {p.relationship || "Patient"} · Connected{" "}
                        {p.connectedAt
                          ? new Date(p.connectedAt).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric" }
                            )
                          : ""}
                      </p>
                    </div>
                  </div>
                  {p.needsAttention && (
                    <AlertTriangle className="w-5 h-5 text-warning-500 shrink-0" />
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-4 gap-2 mb-4">
                  <div className="text-center p-2 bg-success-50 rounded-lg">
                    <p className="text-sm font-bold text-success-700">
                      {p.today.taken}
                    </p>
                    <p className="text-[9px] font-bold text-success-500 uppercase">
                      Taken
                    </p>
                  </div>
                  <div className="text-center p-2 bg-destructive-50 rounded-lg">
                    <p className="text-sm font-bold text-destructive-700">
                      {p.today.missed}
                    </p>
                    <p className="text-[9px] font-bold text-destructive-500 uppercase">
                      Missed
                    </p>
                  </div>
                  <div className="text-center p-2 bg-warning-50 rounded-lg">
                    <p className="text-sm font-bold text-warning-700">
                      {p.today.pending}
                    </p>
                    <p className="text-[9px] font-bold text-warning-500 uppercase">
                      Pending
                    </p>
                  </div>
                  <div className="text-center p-2 bg-slate-50 rounded-lg">
                    <p className={`text-sm font-bold ${rateColor}`}>
                      {rate !== null ? `${rate}%` : "–"}
                    </p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">
                      Rate
                    </p>
                  </div>
                </div>

                {/* 7-day insight */}
                {p.recentMissed7d > 0 && (
                  <p className="text-xs text-destructive-600 font-semibold mb-3 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" />
                    {p.recentMissed7d} missed dose
                    {p.recentMissed7d !== 1 ? "s" : ""} in the last 7 days
                  </p>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  <Link
                    href={`/caregiver/patients/${p.patient.id}`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-secondary-600 text-white text-xs font-semibold hover:bg-secondary-700 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
