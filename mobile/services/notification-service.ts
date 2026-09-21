import { api } from "../lib/api";
import type { ApiResponse, Notification } from "../types";

/**
 * Notification Service — Fetch and manage notifications.
 * Placeholder: Will be implemented in a later mobile phase.
 */
export const NotificationService = {
  async getAll(): Promise<ApiResponse<Notification[]>> {
    return api.get<Notification[]>("/api/notifications");
  },

  async markRead(id: string): Promise<ApiResponse<void>> {
    return api.post<void>(`/api/notifications/${id}/read`);
  },

  async markAllRead(): Promise<ApiResponse<void>> {
    return api.post<void>("/api/notifications/read-all");
  },
};
