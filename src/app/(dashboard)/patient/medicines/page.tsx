"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Plus, Search, Filter, Loader2, Pill } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";
import { MedicineCard, type MedicineCardData } from "@/components/medicine/medicine-card";
import { DeleteMedicineDialog } from "@/components/medicine/delete-medicine-dialog";

type FilterType = "all" | "active" | "paused" | "ongoing";

export default function MyMedicinesPage() {
  const [medicines, setMedicines] = useState<MedicineCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Dialog / Action states
  const [deleteTarget, setDeleteTarget] = useState<MedicineCardData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300); // Wait 300ms

    return () => clearTimeout(handler);
  }, [search]);

  // Fetch medicines
  async function fetchMedicines() {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({
        search: debouncedSearch,
        filter: filter,
      });
      const res = await fetch(`/api/medicines?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load medicines");
      setMedicines(data.data || []);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchMedicines();
  }, [debouncedSearch, filter]);

  // Handle pause/resume
  async function handleToggleActive(id: string, activeState: boolean) {
    try {
      setUpdatingId(id);
      const res = await fetch(`/api/medicines/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: activeState }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update medicine");
      
      // Update local state
      setMedicines((prev) =>
        prev.map((med) => (med.id === id ? { ...med, isActive: activeState } : med))
      );
    } catch (err: any) {
      alert(err.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  }

  // Handle delete confirm
  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/medicines/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete medicine");

      setMedicines((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: any) {
      alert(err.message || "Failed to delete medicine");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="My Medicines"
        description="Manage your medicines and reminder schedules."
        icon={Pill}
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

      {/* Search and Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name..."
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-900 text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {(["all", "active", "paused", "ongoing"] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold capitalize transition-all border ${
                filter === f
                  ? "bg-primary-50 border-primary-200 text-primary-700 shadow-sm"
                  : "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Main List Area */}
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState title="Error Loading Medicines" message={error} />
      ) : medicines.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <EmptyState
            icon={Pill}
            title={debouncedSearch || filter !== "all" ? "No medicines found" : "You don't have any medicines yet"}
            description={
              debouncedSearch || filter !== "all"
                ? "Try adjusting your search query or filters to find what you are looking for."
                : "Add your first medicine to configure your reminder schedules and keep track of your doses."
            }
            action={
              !(debouncedSearch || filter !== "all") && (
                <Link
                  href="/patient/medicines/add"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold text-base hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all shadow-sm"
                >
                  <Plus className="w-5 h-5" />
                  Add Your First Medicine
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {medicines.map((med) => (
            <MedicineCard
              key={med.id}
              medicine={med}
              onPause={(id) => handleToggleActive(id, false)}
              onResume={(id) => handleToggleActive(id, true)}
              onDelete={() => setDeleteTarget(med)}
              isUpdating={updatingId === med.id}
            />
          ))}
        </div>
      )}

      {/* Delete Dialog */}
      <DeleteMedicineDialog
        isOpen={!!deleteTarget}
        isDeleting={isDeleting}
        medicineName={deleteTarget?.name || ""}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
