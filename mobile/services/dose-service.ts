/**
 * MediCare Mobile — Dose Service
 *
 * Handles today's schedule and dose actions (taken/snooze/skip).
 * Uses the authenticated API client with auto-refresh.
 */

import { api } from "../lib/api";
import type { MedicineLog } from "../types";

/** Allowed snooze durations — matches backend SNOOZE_DURATIONS */
export const SNOOZE_DURATIONS = [5, 10, 15, 30] as const;
export type SnoozeDuration = (typeof SNOOZE_DURATIONS)[number];

export const DoseService = {
  /** Get today's dose logs for the authenticated patient */
  async getTodayDoses() {
    return api<MedicineLog[]>("/api/medicine-logs/today");
  },

  /** Mark a dose as taken */
  async markTaken(logId: string) {
    return api<MedicineLog>(`/api/medicine-logs/${logId}/taken`, {
      method: "POST",
    });
  },

  /** Snooze a dose for the specified duration */
  async snooze(logId: string, duration: SnoozeDuration) {
    return api<MedicineLog>(`/api/medicine-logs/${logId}/snooze`, {
      method: "POST",
      body: { duration },
    });
  },

  /** Skip a dose with an optional reason */
  async skip(logId: string, reason?: string) {
    return api<MedicineLog>(`/api/medicine-logs/${logId}/skip`, {
      method: "POST",
      body: reason ? { reason } : {},
    });
  },
};
