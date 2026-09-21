import { api } from "../lib/api";
import type { ApiResponse, CaregiverConnection } from "../types";

/**
 * Caregiver Service — Patient connections and monitoring.
 * Placeholder: Will be implemented in a later mobile phase.
 */
export const CaregiverService = {
  async getPatients(): Promise<ApiResponse<CaregiverConnection[]>> {
    return api.get<CaregiverConnection[]>("/api/caregiver/patients");
  },

  async connectToPatient(invitationCode: string): Promise<ApiResponse<CaregiverConnection>> {
    return api.post<CaregiverConnection>("/api/caregiver/connect", { invitationCode });
  },
};
