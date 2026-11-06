import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter, useSegments } from "expo-router";
import type { User, LoginPayload, SignupPayload } from "../types";
import { publicApi } from "../lib/api";
import { registerSessionClearedCallback } from "../lib/api";
import {
  setAccessToken,
  setRefreshToken,
  setStoredUser,
  getRefreshToken,
  getStoredUser,
  clearAuthData,
} from "../lib/storage";

// ──────────────────────────────────────────────
// MediCare Mobile — Auth Context
//
// Responsibilities:
// - Current user state
// - Login / Signup / Logout
// - Session restoration on app startup
// - Role-based route protection
//
// CONSTRAINT #8: Does not cause circular dependency.
// Uses registerSessionClearedCallback to communicate
// with ApiClient without importing this file there.
// ──────────────────────────────────────────────

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<string | null>;
  signup: (payload: SignupPayload) => Promise<string | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  login: async () => null,
  signup: async () => null,
  logout: async () => {},
});

export function useAuth(): AuthContextType {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const segments = useSegments();

  // ─── Logout ───
  const logout = useCallback(async () => {
    // Best-effort: deactivate push token before revoking auth
    try {
      const { getExpoPushToken, deactivateTokenOnBackend } = await import(
        "../services/push-notification-service"
      );
      const token = await getExpoPushToken();
      if (token) {
        await deactivateTokenOnBackend(token);
      }
    } catch {
      // Best effort — don't block logout
    }

    // Best-effort server-side revocation
    const refreshToken = await getRefreshToken();
    if (refreshToken) {
      try {
        await publicApi("/api/mobile/auth/logout", {
          method: "POST",
          body: { refreshToken },
        });
      } catch {
        // Best effort
      }
    }

    await clearAuthData();
    setUser(null);
  }, []);

  // ─── Register session-cleared callback (from API client) ───
  useEffect(() => {
    registerSessionClearedCallback(() => {
      clearAuthData().then(() => {
        setUser(null);
      });
    });
  }, []);

  // ─── Restore Session on Startup ───
  useEffect(() => {
    async function restoreSession() {
      try {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) {
          setIsLoading(false);
          return;
        }

        // Attempt to refresh the session
        const result = await publicApi<{ user: User; accessToken: string; refreshToken: string }>(
          "/api/mobile/auth/refresh",
          {
            method: "POST",
            body: { refreshToken },
          }
        );

        if (result.success && result.user) {
          const userData = result.user as unknown as User;
          const tokens = result as unknown as { accessToken: string; refreshToken: string };
          await setAccessToken(tokens.accessToken);
          await setRefreshToken(tokens.refreshToken);
          await setStoredUser(userData as unknown as Record<string, unknown>);
          setUser(userData);
        } else {
          // Refresh failed — try stored user as fallback display
          // but still mark as unauthenticated if refresh truly failed
          await clearAuthData();
        }
      } catch {
        await clearAuthData();
      } finally {
        setIsLoading(false);
      }
    }

    restoreSession();
  }, []);

  // ─── Route Protection ───
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(tabs)" || segments[0] === "(caregiver)";
    const inMedicineGroup = segments[0] === "medicine";

    if (!user && (inAuthGroup || inMedicineGroup)) {
      // Not authenticated but trying to access protected route
      router.replace("/");
    } else if (user && !inAuthGroup && !inMedicineGroup) {
      // Authenticated but on a public page — redirect to dashboard
      const currentSegment = segments[0];
      if (currentSegment === undefined || currentSegment === "login" || currentSegment === "signup") {
        if (user.role === "CAREGIVER") {
          router.replace("/(caregiver)");
        } else {
          router.replace("/(tabs)");
        }
      }
    }
  }, [user, segments, isLoading, router]);

  // ─── Login ───
  const login = useCallback(async (payload: LoginPayload): Promise<string | null> => {
    const result = await publicApi("/api/mobile/auth/login", {
      method: "POST",
      body: payload,
    });

    if (!result.success) {
      return result.error || "Login failed. Please try again.";
    }

    const data = result as unknown as { user: User; accessToken: string; refreshToken: string };

    await setAccessToken(data.accessToken);
    await setRefreshToken(data.refreshToken);
    await setStoredUser(data.user as unknown as Record<string, unknown>);
    setUser(data.user);

    return null; // null = success
  }, []);

  // ─── Signup ───
  const signup = useCallback(async (payload: SignupPayload): Promise<string | null> => {
    const result = await publicApi("/api/mobile/auth/register", {
      method: "POST",
      body: payload,
    });

    if (!result.success) {
      return result.error || "Registration failed. Please try again.";
    }

    const data = result as unknown as { user: User; accessToken: string; refreshToken: string };

    await setAccessToken(data.accessToken);
    await setRefreshToken(data.refreshToken);
    await setStoredUser(data.user as unknown as Record<string, unknown>);
    setUser(data.user);

    return null; // null = success
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
