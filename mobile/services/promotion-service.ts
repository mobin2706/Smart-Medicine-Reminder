import { api } from "../lib/api";
import type { ApiResponse, Promotion } from "../types";

/**
 * Promotion Service — Fetch active promotions.
 * Placeholder: Will be implemented in a later mobile phase.
 */
export const PromotionService = {
  async getActive(): Promise<ApiResponse<Promotion[]>> {
    return api.get<Promotion[]>("/api/promotions");
  },
};
