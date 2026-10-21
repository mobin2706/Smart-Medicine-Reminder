/**
 * MediCare Mobile — Medicine Service
 *
 * Real CRUD operations against the MediCare backend.
 * Uses the authenticated API client with auto-refresh.
 */

import { api } from "../lib/api";
import type { Medicine, MedicineCreatePayload, MedicineUpdatePayload } from "../types";

export const MedicineService = {
  /** Get all medicines for the authenticated patient */
  async getAll(filter?: string, search?: string) {
    const params = new URLSearchParams();
    if (filter && filter !== "all") params.set("filter", filter);
    if (search) params.set("search", search);
    const qs = params.toString();
    return api<Medicine[]>(`/api/medicines${qs ? `?${qs}` : ""}`);
  },

  /** Get a single medicine by ID */
  async getById(id: string) {
    return api<Medicine>(`/api/medicines/${id}`);
  },

  /** Create a new medicine with schedules */
  async create(payload: MedicineCreatePayload) {
    return api<Medicine>("/api/medicines", {
      method: "POST",
      body: payload,
    });
  },

  /** Update a medicine */
  async update(id: string, payload: MedicineUpdatePayload) {
    return api<Medicine>(`/api/medicines/${id}`, {
      method: "PATCH",
      body: payload,
    });
  },

  /** Delete a medicine (cascades to schedules and logs) */
  async delete(id: string) {
    return api(`/api/medicines/${id}`, {
      method: "DELETE",
    });
  },
};
