/**
 * MediCare Mobile — Notification Service
 *
 * Fetches and manages notifications from the existing backend API.
 * Uses the authenticated API client with auto-refresh.
 *
 * NOTE: This is data integration only — no push notifications in Phase 2.
 */

import { api } from "../lib/api";
import type { Notification } from "../types";

export const NotificationService = {
  /** Get notifications for the authenticated user */
  async getAll(limit: number = 50) {
    return api<Notification[]>(`/api/notifications?limit=${limit}`);
  },

  /** Mark a single notification as read */
  async markRead(id: string) {
    return api(`/api/notifications/${id}/read`, {
      method: "PATCH",
    });
  },

  /** Mark all notifications as read */
  async markAllRead() {
    return api("/api/notifications/read-all", {
      method: "POST",
    });
  },
};
