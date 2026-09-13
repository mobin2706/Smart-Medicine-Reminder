"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Megaphone,
  Plus,
  CheckCircle2,
  Clock,
  XCircle,
  Pause,
  Trash2,
  Pencil,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";

interface Promotion {
  id: string;
  title: string;
  description: string | null;
  companyName: string;
  medicineName: string | null;
  imageUrl: string | null;
  label: string;
  startDate: string;
  endDate: string | null;
  isActive: boolean;
  priority: number;
  computedStatus: string;
  createdAt: string;
}

const STATUS_STYLES: Record<string, { icon: typeof CheckCircle2; color: string; bg: string; text: string }> = {
  ACTIVE: { icon: CheckCircle2, color: "text-success-700", bg: "bg-success-50", text: "Active" },
  SCHEDULED: { icon: Clock, color: "text-primary-700", bg: "bg-primary-50", text: "Scheduled" },
  EXPIRED: { icon: XCircle, color: "text-slate-500", bg: "bg-slate-100", text: "Expired" },
  INACTIVE: { icon: Pause, color: "text-warning-700", bg: "bg-warning-50", text: "Inactive" },
};

export default function AdminPromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPromotions = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/promotions");
      const json = await res.json();
      if (json.success) setPromotions(json.data);
    } catch (err) {
      console.error("Failed to load promotions:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPromotions();
  }, [fetchPromotions]);

  async function toggleActive(id: string, currentActive: boolean) {
    try {
      await fetch(`/api/admin/promotions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      fetchPromotions();
    } catch (err) {
      console.error("Toggle failed:", err);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await fetch(`/api/admin/promotions/${deleteId}`, { method: "DELETE" });
      setDeleteId(null);
      fetchPromotions();
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <DashboardSkeleton />;

  const activeCount = promotions.filter((p) => p.computedStatus === "ACTIVE").length;
  const scheduledCount = promotions.filter((p) => p.computedStatus === "SCHEDULED").length;
  const expiredCount = promotions.filter((p) => p.computedStatus === "EXPIRED").length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <PageHeader
          title="Promotion Management"
          description="Manage sponsored and featured healthcare-product content."
          icon={Megaphone}
        />
        <Link
          href="/admin/promotions/new"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-all shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Promotion
        </Link>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-success-50 rounded-xl p-3 text-center border border-success-100">
          <p className="text-2xl font-extrabold text-success-700">{activeCount}</p>
          <p className="text-[10px] font-bold text-success-600 uppercase tracking-wider">Active</p>
        </div>
        <div className="bg-primary-50 rounded-xl p-3 text-center border border-primary-100">
          <p className="text-2xl font-extrabold text-primary-700">{scheduledCount}</p>
          <p className="text-[10px] font-bold text-primary-600 uppercase tracking-wider">Scheduled</p>
        </div>
        <div className="bg-slate-100 rounded-xl p-3 text-center border border-slate-200">
          <p className="text-2xl font-extrabold text-slate-600">{expiredCount}</p>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Expired</p>
        </div>
      </div>

      {promotions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={Megaphone}
            title="No promotions yet"
            description="Create your first promotion to display sponsored or featured content to patients."
            action={
              <Link
                href="/admin/promotions/new"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-primary-600 text-white font-semibold text-base hover:bg-primary-700"
              >
                <Plus className="w-5 h-5" />
                Create First Promotion
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Title</th>
                  <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Company</th>
                  <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Dates</th>
                  <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Priority</th>
                  <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {promotions.map((promo) => {
                  const statusConfig = STATUS_STYLES[promo.computedStatus] || STATUS_STYLES.INACTIVE;
                  const StatusIcon = statusConfig.icon;

                  return (
                    <tr key={promo.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <div>
                          <p className="text-sm font-bold text-slate-800">{promo.title}</p>
                          {promo.medicineName && (
                            <p className="text-xs text-slate-500">{promo.medicineName}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">{promo.companyName}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${statusConfig.bg} ${statusConfig.color}`}>
                          <StatusIcon className="w-3.5 h-3.5" />
                          {statusConfig.text}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs text-slate-600">
                          {new Date(promo.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {promo.endDate
                            ? `→ ${new Date(promo.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
                            : "No expiry"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="text-sm font-bold text-slate-700">{promo.priority}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/promotions/${promo.id}/edit`}
                            className="p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-500 hover:text-primary-600"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => toggleActive(promo.id, promo.isActive)}
                            className="p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-500 hover:text-warning-600"
                            title={promo.isActive ? "Deactivate" : "Activate"}
                          >
                            {promo.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => setDeleteId(promo.id)}
                            className="p-2 rounded-lg hover:bg-destructive-50 transition-colors text-slate-500 hover:text-destructive-600"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {promotions.map((promo) => {
              const statusConfig = STATUS_STYLES[promo.computedStatus] || STATUS_STYLES.INACTIVE;
              const StatusIcon = statusConfig.icon;

              return (
                <div key={promo.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{promo.title}</p>
                      <p className="text-xs text-slate-500">{promo.companyName}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${statusConfig.bg} ${statusConfig.color}`}>
                      <StatusIcon className="w-3 h-3" />
                      {statusConfig.text}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                    <span>Priority: {promo.priority}</span>
                    <span>
                      {new Date(promo.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      {promo.endDate ? ` → ${new Date(promo.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/admin/promotions/${promo.id}/edit`}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </Link>
                    <button
                      onClick={() => toggleActive(promo.id, promo.isActive)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-warning-700 hover:bg-warning-50"
                    >
                      {promo.isActive ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                      {promo.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      onClick={() => setDeleteId(promo.id)}
                      className="py-2 px-3 rounded-xl border border-destructive-200 text-xs font-semibold text-destructive-600 hover:bg-destructive-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-base font-bold text-slate-800 mb-2">
              Delete this promotion?
            </h3>
            <p className="text-sm text-slate-500 mb-5">
              This action cannot be undone. The promotion will be permanently removed.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-2.5 rounded-xl bg-destructive-600 text-white text-sm font-semibold hover:bg-destructive-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
