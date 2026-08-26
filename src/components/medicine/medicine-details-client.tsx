"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Pencil,
  Pause,
  Play,
  Trash2,
  Calendar,
  Clock,
  FileText,
  User,
  Activity,
  AlertCircle,
} from "lucide-react";
import { MedicineTypeIcon, getMedicineTypeLabel } from "./medicine-type-icon";
import { MedicineStatusBadge } from "./medicine-status-badge";
import { DeleteMedicineDialog } from "./delete-medicine-dialog";
import { formatDate, formatTime } from "@/lib/utils";
import type { Medicine, MedicineSchedule } from "@prisma/client";

interface MedicineDetailsClientProps {
  medicine: Medicine & { schedules: MedicineSchedule[] };
}

export function MedicineDetailsClient({ medicine: initialMedicine }: MedicineDetailsClientProps) {
  const router = useRouter();
  const [medicine, setMedicine] = useState(initialMedicine);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Group unique times and days
  const uniqueTimes = [
    ...new Set(medicine.schedules.map((s) => s.reminderTime)),
  ].sort();

  const allDaysNull = medicine.schedules.every((s) => s.dayOfWeek === null);
  const daysText = allDaysNull
    ? "Every day"
    : getDaysText(medicine.schedules.map((s) => s.dayOfWeek).filter((d): d is number => d !== null));

  // Toggle active state
  async function handleToggleActive() {
    try {
      setIsUpdating(true);
      const activeState = !medicine.isActive;
      const res = await fetch(`/api/medicines/${medicine.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: activeState }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");
      
      setMedicine((prev) => ({ ...prev, isActive: activeState }));
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to update status");
    } finally {
      setIsUpdating(false);
    }
  }

  // Handle delete
  async function handleDelete() {
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/medicines/${medicine.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete medicine");

      router.push("/patient/medicines");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete medicine");
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div className="flex items-center gap-3">
        <Link
          href="/patient/medicines"
          className="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors min-h-0"
          aria-label="Back to medicines"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <span className="text-sm font-semibold text-slate-500">Back to medicines</span>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Info card */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
            <div className="flex items-center gap-4">
              <MedicineTypeIcon type={medicine.type} size="lg" />
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{medicine.name}</h1>
                <p className="text-base text-slate-500 mt-1">
                  {medicine.dosage} · {getMedicineTypeLabel(medicine.type)}
                </p>
                <MedicineStatusBadge
                  isActive={medicine.isActive}
                  endDate={medicine.endDate}
                  className="mt-2"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto mt-4 sm:mt-0">
              <Link
                href={`/patient/medicines/${medicine.id}/edit`}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all min-h-0"
              >
                <Pencil className="w-4 h-4" />
                Edit
              </Link>
              <button
                onClick={handleToggleActive}
                disabled={isUpdating}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all min-h-0 ${
                  medicine.isActive
                    ? "bg-warning-50 border border-warning-200 text-warning-700 hover:bg-warning-100"
                    : "bg-success-50 border border-success-200 text-success-700 hover:bg-success-100"
                }`}
              >
                {medicine.isActive ? (
                  <>
                    <Pause className="w-4 h-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Resume
                  </>
                )}
              </button>
              <button
                onClick={() => setShowDeleteDialog(true)}
                disabled={isUpdating}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-destructive-50 border border-destructive-200 text-sm font-semibold text-destructive-700 hover:bg-destructive-100 transition-all min-h-0"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>

          {/* Details */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
              Medicine Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Frequency */}
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                  <Activity className="w-5 h-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Frequency
                  </p>
                  <p className="text-base font-semibold text-slate-800 mt-1">
                    {medicine.frequency}
                  </p>
                </div>
              </div>

              {/* Reminder Times */}
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Reminder Times
                  </p>
                  <p className="text-base font-semibold text-slate-800 mt-1">
                    {uniqueTimes.length > 0
                      ? uniqueTimes.map((t) => formatTime(t)).join(", ")
                      : "No times set"}
                  </p>
                </div>
              </div>

              {/* Repeats On */}
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Repeats On
                  </p>
                  <p className="text-base font-semibold text-slate-800 mt-1">
                    {daysText}
                  </p>
                </div>
              </div>

              {/* Start & End Dates */}
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Duration
                  </p>
                  <p className="text-base font-semibold text-slate-800 mt-1">
                    {formatDate(medicine.startDate)} to{" "}
                    {medicine.endDate ? formatDate(medicine.endDate) : "Ongoing"}
                  </p>
                </div>
              </div>
            </div>

            {/* Special Instructions */}
            {medicine.instructions && (
              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-slate-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Instructions
                    </p>
                    <p className="text-base text-slate-700 mt-1 bg-slate-50 rounded-xl p-4 border border-slate-100">
                      {medicine.instructions}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right column: Future Timeline/Schedule Preview */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4">
              Schedule Preview
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              Daily configured timeline for this medicine:
            </p>

            {medicine.schedules.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-sm">
                No reminders configured.
              </div>
            ) : (
              <div className="relative border-l-2 border-slate-100 pl-4 ml-2 space-y-6">
                {medicine.schedules
                  .sort((a, b) => a.reminderTime.localeCompare(b.reminderTime))
                  .map((s, idx) => (
                    <div key={s.id} className="relative">
                      {/* Timeline dot */}
                      <div className="absolute -left-[25px] top-1.5 w-3 h-3 rounded-full bg-primary-500 border-2 border-white ring-4 ring-primary-50" />
                      <div>
                        <p className="text-base font-semibold text-slate-800">
                          {formatTime(s.reminderTime)}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {s.dayOfWeek !== null
                            ? `Repeats: ${getDayName(s.dayOfWeek)}`
                            : "Repeats: Every day"}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation */}
      <DeleteMedicineDialog
        isOpen={showDeleteDialog}
        isDeleting={isDeleting}
        medicineName={medicine.name}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

// ─── Helpers ───

function getDayName(day: number): string {
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return dayNames[day] || "Every day";
}

function getDaysText(days: number[]): string {
  if (days.length === 0 || days.length === 7) return "Every day";

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weekdays = [1, 2, 3, 4, 5];
  const weekends = [0, 6];

  if (
    days.length === 5 &&
    weekdays.every((d) => days.includes(d))
  ) {
    return "Weekdays";
  }
  if (
    days.length === 2 &&
    weekends.every((d) => days.includes(d))
  ) {
    return "Weekends";
  }

  return days
    .sort((a, b) => a - b)
    .map((d) => dayNames[d])
    .join(", ");
}
