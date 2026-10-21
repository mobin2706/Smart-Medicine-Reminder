/**
 * MediCare Mobile — Auth Service
 *
 * Real API calls to the MediCare backend.
 * Token management is handled by the API client and AuthContext.
 */

import { publicApi } from "../lib/api";
import type { LoginPayload, SignupPayload, AuthResponse } from "../types";

export const AuthService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const result = await publicApi("/api/mobile/auth/login", {
      method: "POST",
      body: payload,
    });
    return result as unknown as AuthResponse;
  },

  async register(payload: SignupPayload): Promise<AuthResponse> {
    const result = await publicApi("/api/mobile/auth/register", {
      method: "POST",
      body: payload,
    });
    return result as unknown as AuthResponse;
  },

  async refresh(refreshToken: string) {
    return publicApi("/api/mobile/auth/refresh", {
      method: "POST",
      body: { refreshToken },
    });
  },

  async logout(refreshToken: string | null) {
    return publicApi("/api/mobile/auth/logout", {
      method: "POST",
      body: refreshToken ? { refreshToken } : {},
    });
  },
};
