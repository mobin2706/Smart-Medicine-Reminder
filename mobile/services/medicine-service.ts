import { api } from "../lib/api";
import type { ApiResponse, Medicine } from "../types";

/**
 * Medicine Service — CRUD operations for medicines.
 * Placeholder: Will be implemented in a later mobile phase.
 */
export const MedicineService = {
  async getAll(): Promise<ApiResponse<Medicine[]>> {
    return api.get<Medicine[]>("/api/medicines");
  },

  async getById(id: string): Promise<ApiResponse<Medicine>> {
    return api.get<Medicine>(`/api/medicines/${id}`);
  },

  async create(data: Partial<Medicine>): Promise<ApiResponse<Medicine>> {
    return api.post<Medicine>("/api/medicines", data);
  },

  async update(id: string, data: Partial<Medicine>): Promise<ApiResponse<Medicine>> {
    return api.patch<Medicine>(`/api/medicines/${id}`, data);
  },

  async remove(id: string): Promise<ApiResponse<void>> {
    return api.del<void>(`/api/medicines/${id}`);
  },
};
