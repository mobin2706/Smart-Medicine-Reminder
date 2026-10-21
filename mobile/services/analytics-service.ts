/**
 * MediCare Mobile — Analytics Service
 *
 * Fetches adherence analytics from the existing backend API.
 * Uses the authenticated API client with auto-refresh.
 */

import { api } from "../lib/api";
import type { AdherenceData } from "../types";

export type AdherenceRange = "7d" | "30d" | "90d" | "this_week" | "this_month";

export const AnalyticsService = {
  /** Get adherence analytics for the authenticated patient */
  async getAdherence(range: AdherenceRange = "7d", medicineId?: string) {
    const params = new URLSearchParams({ range });
    if (medicineId) params.set("medicineId", medicineId);
    return api<AdherenceData>(`/api/analytics/adherence?${params.toString()}`);
  },
};
