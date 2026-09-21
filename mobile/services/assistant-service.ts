import { api } from "../lib/api";
import type { ApiResponse } from "../types";

/**
 * Assistant Service — AI medication assistant.
 * Placeholder: Will be implemented in a later mobile phase.
 */
export const AssistantService = {
  async sendMessage(
    message: string,
    history?: Array<{ role: string; content: string }>
  ): Promise<ApiResponse<{ response: string }>> {
    return api.post<{ response: string }>("/api/patient/assistant", {
      message,
      history,
    });
  },
};
