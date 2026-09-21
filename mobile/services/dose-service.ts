import { api } from "../lib/api";
import type { ApiResponse, MedicineLog } from "../types";

/**
 * Dose Service — Today's doses and log actions.
 *
 * Renamed from schedule-service.ts to better reflect its purpose:
 * this handles daily dose tracking, not schedule CRUD.
 *
 * Placeholder: Will be connected to the backend in a later mobile phase.
 */
export const DoseService = {
  async getTodayDoses(): Promise<ApiResponse<MedicineLog[]>> {
    return api.get<MedicineLog[]>("/api/medicine-logs/today");
  },

  async markTaken(logId: string): Promise<ApiResponse<MedicineLog>> {
    return api.post<MedicineLog>(`/api/medicine-logs/${logId}/taken`);
  },

  async snooze(logId: string): Promise<ApiResponse<MedicineLog>> {
    return api.post<MedicineLog>(`/api/medicine-logs/${logId}/snooze`);
  },

  async skip(logId: string, reason?: string): Promise<ApiResponse<MedicineLog>> {
    return api.post<MedicineLog>(`/api/medicine-logs/${logId}/skip`, { reason });
  },
};
