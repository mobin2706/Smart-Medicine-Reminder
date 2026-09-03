"use client";

import { useState } from "react";
import { X, CheckCircle2, Clock, SkipForward, Loader2 } from "lucide-react";
import { MedicineTypeIcon } from "./medicine-type-icon";
import { DoseStatusBadge } from "./dose-status-badge";
import { SNOOZE_DURATIONS, type SnoozeDuration } from "@/lib/reminder-constants";
import type { MedicineLogStatus, MedicineType } from "@prisma/client";

interface ReminderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  log: {
    id: string;
    status: MedicineLogStatus;
    scheduledTime: string | Date;
    snoozedUntil?: string | Date | null;
    medicine: {
      id: string;
      name: string;
      type: MedicineType;
      dosage: string;
      instructions?: string | null;
    };
  } | null;
  onAction: (logId: string, action: "taken" | "snooze" | "skip", duration?: number) => Promise<void>;
}

export function ReminderDialog({
  isOpen,
  onClose,
  log,
  onAction,
}: ReminderDialogProps) {
  const [showSnoozeOptions, setShowSnoozeOptions] = useState(false);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  if (!isOpen || !log) return null;

  const scheduledTime = new Date(log.scheduledTime).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const isFinal = ["TAKEN", "SKIPPED", "MISSED"].includes(log.status);

  async function handleAction(
    action: "taken" | "snooze" | "skip",
    duration?: number
  ) {
    try {
      setLoadingAction(action);
      await onAction(log!.id, action, duration);
      setShowSnoozeOptions(false);
      onClose();
    } catch {
      // Error handled by parent
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Medicine Reminder</h2>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-500 transition-colors"
            aria-label="Close reminder"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Medicine Info */}
        <div className="p-6 space-y-5">
          <div className="flex items-center gap-4">
            <MedicineTypeIcon type={log.medicine.type} size="lg" />
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-bold text-slate-900 truncate">
                {log.medicine.name}
              </h3>
              <p className="text-base text-slate-500 font-semibold mt-0.5">
                {log.medicine.dosage}
              </p>
            </div>
          </div>

          {/* Scheduled Time */}
          <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
            <Clock className="w-5 h-5 text-slate-400 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Scheduled Time
              </p>
              <p className="text-lg font-bold text-slate-800">{scheduledTime}</p>
            </div>
          </div>

          {/* Instructions */}
          {log.medicine.instructions && (
            <div className="p-4 bg-primary-50/50 rounded-xl border border-primary-100">
              <p className="text-xs font-bold text-primary-400 uppercase tracking-wider mb-1">
                Instructions
              </p>
              <p className="text-sm text-primary-700 font-semibold">
                {log.medicine.instructions}
              </p>
            </div>
          )}

          {/* Current Status */}
          <div className="flex items-center justify-center">
            <DoseStatusBadge
              status={log.status}
              snoozedUntil={log.snoozedUntil}
            />
          </div>

          {/* Action Buttons — only for non-final states */}
          {!isFinal && (
            <div className="space-y-3">
              {/* Take Medicine */}
              <button
                onClick={() => handleAction("taken")}
                disabled={!!loadingAction}
                className="w-full flex items-center justify-center gap-3 py-4 px-6 rounded-xl bg-success-600 text-white font-bold text-lg hover:bg-success-700 focus:outline-none focus:ring-2 focus:ring-success-500 focus:ring-offset-2 transition-all disabled:opacity-50 shadow-sm"
              >
                {loadingAction === "taken" ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-6 h-6" />
                )}
                Take Medicine
              </button>

              {/* Snooze */}
              {!showSnoozeOptions ? (
                <button
                  onClick={() => setShowSnoozeOptions(true)}
                  disabled={!!loadingAction}
                  className="w-full flex items-center justify-center gap-3 py-4 px-6 rounded-xl bg-warning-50 border-2 border-warning-200 text-warning-700 font-bold text-lg hover:bg-warning-100 focus:outline-none focus:ring-2 focus:ring-warning-400 focus:ring-offset-2 transition-all disabled:opacity-50"
                >
                  <Clock className="w-6 h-6" />
                  Snooze
                </button>
              ) : (
                <div className="bg-warning-50/50 border border-warning-200 rounded-xl p-4 space-y-3">
                  <p className="text-sm font-bold text-warning-700 text-center">
                    Snooze for how long?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {SNOOZE_DURATIONS.map((dur) => (
                      <button
                        key={dur}
                        onClick={() => handleAction("snooze", dur)}
                        disabled={!!loadingAction}
                        className="py-3 px-4 rounded-xl bg-white border border-warning-200 text-warning-700 font-bold text-base hover:bg-warning-100 focus:outline-none focus:ring-2 focus:ring-warning-400 transition-all disabled:opacity-50"
                      >
                        {loadingAction === "snooze" ? (
                          <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                        ) : (
                          `${dur} min`
                        )}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowSnoozeOptions(false)}
                    className="w-full text-sm text-slate-500 font-semibold py-2 hover:text-slate-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* Skip */}
              <button
                onClick={() => handleAction("skip")}
                disabled={!!loadingAction}
                className="w-full flex items-center justify-center gap-3 py-4 px-6 rounded-xl bg-slate-50 border-2 border-slate-200 text-slate-600 font-bold text-lg hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 transition-all disabled:opacity-50"
              >
                {loadingAction === "skip" ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <SkipForward className="w-6 h-6" />
                )}
                Skip This Dose
              </button>
            </div>
          )}

          {/* Finalized Message */}
          {isFinal && (
            <div className="text-center py-4 text-slate-500 text-sm bg-slate-50 rounded-xl border border-slate-100">
              This dose has been recorded. No further actions available.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
