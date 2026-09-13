"use client";

import { useState, useEffect, useCallback } from "react";
import {
  UserPlus,
  Users,
  Copy,
  Check,
  X,
  Unlink,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Shield,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";

interface Connection {
  id: string;
  status: string;
  relationship: string | null;
  connectedAt: string | null;
  createdAt: string;
  caregiver: {
    id: string;
    name: string;
    email: string;
    profileImage: string | null;
  };
}

interface PendingInvitation {
  id: string;
  code: string;
  expiresAt: string;
  createdAt: string;
}

export default function PatientCaregiversPage() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [pendingInvitations, setPendingInvitations] = useState<PendingInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [newCode, setNewCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/patient/caregiver-connections");
      const json = await res.json();
      if (json.success) {
        setConnections(json.data.connections);
        setPendingInvitations(json.data.pendingInvitations);
      }
    } catch (err) {
      console.error("Failed to load connections:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function generateCode() {
    setGenerating(true);
    try {
      const res = await fetch("/api/patient/caregiver-invitations", {
        method: "POST",
      });
      const json = await res.json();
      if (json.success) {
        setNewCode(json.data.code);
        fetchData();
      }
    } catch (err) {
      console.error("Failed to generate code:", err);
    } finally {
      setGenerating(false);
    }
  }

  async function copyCode(code: string) {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleAction(
    id: string,
    action: "accept" | "reject" | "disconnect"
  ) {
    setActionLoading(id);
    try {
      const url =
        action === "disconnect"
          ? `/api/patient/caregiver-connections/${id}`
          : `/api/patient/caregiver-connections/${id}/${action}`;
      const method = action === "disconnect" ? "DELETE" : "POST";
      await fetch(url, { method });
      fetchData();
    } catch (err) {
      console.error("Action failed:", err);
    } finally {
      setActionLoading(null);
    }
  }

  const activeConnections = connections.filter((c) => c.status === "ACTIVE");
  const pendingRequests = connections.filter((c) => c.status === "PENDING");

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <PageHeader
          title="My Caregivers"
          description="Manage your caregiver connections. Caregivers can view your medicine schedule and receive alerts for missed doses."
          icon={Users}
        />
        <button
          onClick={generateCode}
          disabled={generating}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-secondary-600 text-white font-semibold text-sm hover:bg-secondary-700 transition-all shadow-sm disabled:opacity-50 shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          {generating ? "Generating..." : "Invite Caregiver"}
        </button>
      </div>

      {/* New invitation code display */}
      {newCode && (
        <div className="bg-secondary-50 border-2 border-secondary-200 rounded-2xl p-6 animate-fade-in">
          <div className="flex items-center gap-3 mb-3">
            <Shield className="w-6 h-6 text-secondary-600" />
            <h3 className="text-base font-bold text-secondary-800">
              Invitation Code Generated
            </h3>
          </div>
          <p className="text-sm text-secondary-700 mb-4">
            Share this code with your caregiver. They can enter it in their
            dashboard to send you a connection request. The code expires in 24
            hours.
          </p>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-mono font-extrabold text-secondary-900 bg-white px-5 py-3 rounded-xl border border-secondary-200 tracking-widest">
              {newCode}
            </span>
            <button
              onClick={() => copyCode(newCode)}
              className="p-3 rounded-xl bg-secondary-600 text-white hover:bg-secondary-700 transition-colors"
              aria-label="Copy code"
            >
              {copied ? (
                <Check className="w-5 h-5" />
              ) : (
                <Copy className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Pending Invitations (unclaimed codes) */}
      {pendingInvitations.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">
            Active Invitation Codes
          </h3>
          <div className="space-y-2">
            {pendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between p-3 bg-slate-50 rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-warning-500" />
                  <span className="font-mono font-bold text-sm text-slate-700">
                    {inv.code}
                  </span>
                </div>
                <span className="text-xs text-slate-500">
                  Expires{" "}
                  {new Date(inv.expiresAt).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <div className="bg-white rounded-2xl border border-warning-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-warning-700 uppercase tracking-wider mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Pending Requests ({pendingRequests.length})
          </h3>
          <p className="text-sm text-slate-600 mb-4">
            Your caregiver will be able to view your medicine schedule and
            missed doses.
          </p>
          <div className="space-y-3">
            {pendingRequests.map((conn) => (
              <div
                key={conn.id}
                className="flex items-center justify-between p-4 bg-warning-50 rounded-xl border border-warning-100"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-warning-200 flex items-center justify-center text-warning-700 font-bold text-sm">
                    {conn.caregiver.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      {conn.caregiver.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {conn.caregiver.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAction(conn.id, "accept")}
                    disabled={actionLoading === conn.id}
                    className="p-2.5 rounded-xl bg-success-600 text-white hover:bg-success-700 transition-colors disabled:opacity-50"
                    aria-label="Accept"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleAction(conn.id, "reject")}
                    disabled={actionLoading === conn.id}
                    className="p-2.5 rounded-xl bg-destructive-600 text-white hover:bg-destructive-700 transition-colors disabled:opacity-50"
                    aria-label="Reject"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Connections */}
      {activeConnections.length > 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-success-500" />
            Connected Caregivers ({activeConnections.length})
          </h3>
          <div className="space-y-3">
            {activeConnections.map((conn) => (
              <div
                key={conn.id}
                className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-secondary-100 flex items-center justify-center text-secondary-700 font-bold text-sm">
                    {conn.caregiver.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      {conn.caregiver.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Connected{" "}
                      {conn.connectedAt
                        ? new Date(conn.connectedAt).toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric", year: "numeric" }
                          )
                        : ""}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleAction(conn.id, "disconnect")}
                  disabled={actionLoading === conn.id}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-destructive-600 hover:bg-destructive-50 transition-colors disabled:opacity-50"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  Disconnect
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        !pendingRequests.length &&
        !pendingInvitations.length && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8">
            <EmptyState
              icon={Users}
              title="No caregivers connected"
              description="Invite a caregiver to monitor your medicine schedule. They'll receive alerts if you miss a dose."
              action={
                <button
                  onClick={generateCode}
                  disabled={generating}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-secondary-600 text-white font-semibold text-base hover:bg-secondary-700 transition-all shadow-sm"
                >
                  <UserPlus className="w-5 h-5" />
                  Invite a Caregiver
                </button>
              }
            />
          </div>
        )
      )}
    </div>
  );
}
