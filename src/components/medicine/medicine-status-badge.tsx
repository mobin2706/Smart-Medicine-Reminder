import { cn } from "@/lib/utils";
import { CheckCircle2, Pause, Clock, Ban } from "lucide-react";

interface MedicineStatusBadgeProps {
  isActive: boolean;
  endDate?: Date | string | null;
  className?: string;
}

export function MedicineStatusBadge({
  isActive,
  endDate,
  className,
}: MedicineStatusBadgeProps) {
  const isCompleted =
    endDate && new Date(endDate) < new Date() && !isActive;
  const isPaused = !isActive && !isCompleted;

  if (isCompleted) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200",
          className
        )}
      >
        <Ban className="w-3.5 h-3.5" />
        Completed
      </span>
    );
  }

  if (isPaused) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-warning-50 text-warning-700 border border-warning-200",
          className
        )}
      >
        <Pause className="w-3.5 h-3.5" />
        Paused
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-success-50 text-success-700 border border-success-200",
        className
      )}
    >
      <CheckCircle2 className="w-3.5 h-3.5" />
      Active
    </span>
  );
}
