"use client";

import Link from "next/link";
import { cn, formatTime, formatDate } from "@/lib/utils";
import { MedicineTypeIcon, getMedicineTypeLabel } from "./medicine-type-icon";
import { MedicineStatusBadge } from "./medicine-status-badge";
import {
  Clock,
  CalendarDays,
  MoreVertical,
  Eye,
  Pencil,
  Pause,
  Play,
  Trash2,
  FileText,
} from "lucide-react";
import { useState } from "react";
import type { MedicineType, MedicineSchedule } from "@prisma/client";

export interface MedicineCardData {
  id: string;
  name: string;
  type: MedicineType;
  dosage: string;
  frequency: string;
  instructions: string | null;
  isActive: boolean;
  startDate: string | Date;
  endDate: string | Date | null;
  schedules: Pick<MedicineSchedule, "reminderTime" | "dayOfWeek">[];
}

interface MedicineCardProps {
  medicine: MedicineCardData;
  onPause?: (id: string) => void;
  onResume?: (id: string) => void;
  onDelete?: (id: string) => void;
  isUpdating?: boolean;
}

export function MedicineCard({
  medicine,
  onPause,
  onResume,
  onDelete,
  isUpdating,
}: MedicineCardProps) {
  const [showMenu, setShowMenu] = useState(false);

  // Get unique reminder times
  const uniqueTimes = [
    ...new Set(medicine.schedules.map((s) => s.reminderTime)),
  ].sort();

  // Get days text
  const allDaysNull = medicine.schedules.every((s) => s.dayOfWeek === null);
  const daysText = allDaysNull
    ? "Every day"
    : getDaysText(medicine.schedules.map((s) => s.dayOfWeek).filter((d): d is number => d !== null));

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-slate-200 p-5 card-hover relative transition-all",
        !medicine.isActive && "opacity-75",
        isUpdating && "pointer-events-none opacity-50"
      )}
    >
      {/* Top Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <MedicineTypeIcon type={medicine.type} size="lg" />
          <div className="min-w-0 flex-1">
            <Link
              href={`/patient/medicines/${medicine.id}`}
              className="text-base font-semibold text-slate-900 hover:text-primary-600 transition-colors truncate block min-h-0"
            >
              {medicine.name}
            </Link>
            <p className="text-sm text-slate-500 mt-0.5">
              {medicine.dosage} · {getMedicineTypeLabel(medicine.type)}
            </p>
            <MedicineStatusBadge
              isActive={medicine.isActive}
              endDate={medicine.endDate}
              className="mt-2"
            />
          </div>
        </div>

        {/* Menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-slate-100 transition-colors min-h-0"
            aria-label="Medicine actions"
          >
            <MoreVertical className="w-4 h-4 text-slate-400" />
          </button>

          {showMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowMenu(false)}
              />
              <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl shadow-lg border border-slate-200 z-50 overflow-hidden animate-fade-in py-1">
                <Link
                  href={`/patient/medicines/${medicine.id}`}
                  onClick={() => setShowMenu(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  View Details
                </Link>
                <Link
                  href={`/patient/medicines/${medicine.id}/edit`}
                  onClick={() => setShowMenu(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                  Edit
                </Link>
                {medicine.isActive ? (
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onPause?.(medicine.id);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-warning-600 hover:bg-warning-50 transition-colors"
                  >
                    <Pause className="w-4 h-4" />
                    Pause Medicine
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onResume?.(medicine.id);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-success-600 hover:bg-success-50 transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    Resume Medicine
                  </button>
                )}
                <div className="border-t border-slate-100 my-1" />
                <button
                  onClick={() => {
                    setShowMenu(false);
                    onDelete?.(medicine.id);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-destructive-600 hover:bg-destructive-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Schedule Info */}
      <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
          <span>
            {uniqueTimes.length > 0
              ? uniqueTimes.map((t) => formatTime(t)).join(", ")
              : "No times set"}
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <CalendarDays className="w-4 h-4 text-slate-400 shrink-0" />
          <span>{daysText}</span>
        </div>
        {medicine.instructions && (
          <div className="flex items-start gap-2 text-sm text-slate-500">
            <FileText className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span className="line-clamp-1">{medicine.instructions}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function getDaysText(days: number[]): string {
  if (days.length === 0) return "Every day";
  if (days.length === 7) return "Every day";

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
