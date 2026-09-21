import { api } from "../lib/api";
import type { ApiResponse, AdherenceSummary } from "../types";

/**
 * Analytics Service — Adherence tracking.
 * Placeholder: Will be implemented in a later mobile phase.
 */
export const AnalyticsService = {
  async getAdherence(range: string = "7d"): Promise<ApiResponse<AdherenceSummary>> {
    return api.get<AdherenceSummary>(`/api/analytics/adherence?range=${range}`);
  },
};
