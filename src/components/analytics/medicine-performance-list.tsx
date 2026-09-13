"use client";

import { MedicineTypeIcon } from "@/components/medicine/medicine-type-icon";
import type { MedicineType } from "@prisma/client";

interface MedicinePerf {
  id: string;
  name: string;
  type: string;
  dosage: string;
  taken: number;
  missed: number;
  skipped: number;
  total: number;
  completionRate: number | null;
}

interface MedicinePerformanceListProps {
  data: MedicinePerf[];
}

export function MedicinePerformanceList({
  data,
}: MedicinePerformanceListProps) {
  if (data.length === 0) {
    return (
      <div className="text-center py-6 text-sm text-slate-400">
        No medicine data available for this period.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((med) => {
        const rateColor =
          med.completionRate === null
            ? "text-slate-400"
            : med.completionRate >= 90
              ? "text-success-700"
              : med.completionRate >= 70
                ? "text-warning-700"
                : "text-destructive-700";

        const barWidth =
          med.completionRate !== null ? `${med.completionRate}%` : "0%";
        const barColor =
          med.completionRate === null
            ? "bg-slate-200"
            : med.completionRate >= 90
              ? "bg-success-500"
              : med.completionRate >= 70
                ? "bg-warning-500"
                : "bg-destructive-500";

        return (
          <div
            key={med.id}
            className="bg-white rounded-xl border border-slate-200 p-4 card-hover"
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3 min-w-0">
                <MedicineTypeIcon type={med.type as MedicineType} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 truncate">
                    {med.name}
                  </p>
                  <p className="text-xs text-slate-500">{med.dosage}</p>
                </div>
              </div>

              <span className={`text-lg font-extrabold ${rateColor}`}>
                {med.completionRate !== null
                  ? `${med.completionRate}%`
                  : "–"}
              </span>
            </div>

            {/* Progress bar */}
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-3">
              <div
                className={`h-full rounded-full transition-all ${barColor}`}
                style={{ width: barWidth }}
              />
            </div>

            {/* Stats row */}
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-success-600">
                ✓ {med.taken} taken
              </span>
              <span className="text-destructive-600">
                ✗ {med.missed} missed
              </span>
              <span className="text-slate-400">
                ↷ {med.skipped} skipped
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
