import { api } from "../lib/api";
import type { ApiResponse, User, LoginPayload, SignupPayload } from "../types";

/**
 * Auth Service — Handles registration and login.
 *
 * Phase 1: Registration calls the existing /api/auth/register endpoint.
 * Login requires a mobile-compatible auth endpoint (future phase).
 */

export const AuthService = {
  /**
   * Register a new user (PATIENT or CAREGIVER only).
   * Uses the existing Next.js /api/auth/register endpoint.
   */
  async register(payload: SignupPayload): Promise<ApiResponse<User>> {
    return api.post<User>("/api/auth/register", payload);
  },

  /**
   * Login with email and password.
   *
   * TODO (Mobile Phase 2): The web app uses Auth.js with HTTP-only cookies,
   * which React Native cannot use. A mobile-compatible auth endpoint
   * will be needed that returns a bearer token.
   *
   * For now, this calls the credentials provider but will need backend
   * modification to return a token instead of setting a cookie.
   */
  async login(_payload: LoginPayload): Promise<ApiResponse<{ user: User; token: string }>> {
    // Placeholder — real implementation requires backend support
    return {
      success: false,
      error: "Mobile login is not yet connected to the backend. This will be implemented in Mobile Phase 2.",
    };
  },

  /**
   * Logout — clears local auth data.
   */
  async logout(): Promise<void> {
    const { clearAuthData } = await import("../lib/storage");
    await clearAuthData();
  },
};
