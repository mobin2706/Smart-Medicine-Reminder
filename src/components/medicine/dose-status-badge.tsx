"use client";

import { CheckCircle2, Clock, XCircle, SkipForward, AlertTriangle } from "lucide-react";
import type { MedicineLogStatus } from "@prisma/client";

interface DoseStatusBadgeProps {
  status: MedicineLogStatus;
  takenAt?: Date | string | null;
  snoozedUntil?: Date | string | null;
  className?: string;
}

const statusConfig: Record<
  MedicineLogStatus,
  {
    label: string;
    icon: typeof CheckCircle2;
    bg: string;
    text: string;
    border: string;
  }
> = {
  PENDING: {
    label: "Pending",
    icon: Clock,
    bg: "bg-warning-50",
    text: "text-warning-700",
    border: "border-warning-200",
  },
  TAKEN: {
    label: "Taken",
    icon: CheckCircle2,
    bg: "bg-success-50",
    text: "text-success-700",
    border: "border-success-200",
  },
  SNOOZED: {
    label: "Snoozed",
    icon: Clock,
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  MISSED: {
    label: "Missed",
    icon: XCircle,
    bg: "bg-destructive-50",
    text: "text-destructive-700",
    border: "border-destructive-200",
  },
  SKIPPED: {
    label: "Skipped",
    icon: SkipForward,
    bg: "bg-slate-50",
    text: "text-slate-600",
    border: "border-slate-200",
  },
};

export function DoseStatusBadge({
  status,
  takenAt,
  snoozedUntil,
  className = "",
}: DoseStatusBadgeProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  let extraText = "";
  if (status === "TAKEN" && takenAt) {
    const time = new Date(takenAt).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    extraText = ` at ${time}`;
  }
  if (status === "SNOOZED" && snoozedUntil) {
    const time = new Date(snoozedUntil).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    extraText = ` until ${time}`;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border ${config.bg} ${config.text} ${config.border} ${className}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {config.label}
      {extraText && (
        <span className="font-semibold normal-case tracking-normal">
          {extraText}
        </span>
      )}
    </span>
  );
}
