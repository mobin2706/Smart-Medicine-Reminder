import { Config } from "../constants/config";
import {
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
  clearAuthData,
} from "./storage";

const API_BASE_URL = Config.API_URL;
const REQUEST_TIMEOUT = Config.REQUEST_TIMEOUT;

// ──────────────────────────────────────────────
// MediCare Mobile API Client
//
// Features:
// - Automatic Bearer token attachment
// - Single-flight refresh on 401
// - Configurable timeout
// - Never logs tokens or auth headers
//
// CONSTRAINT #8: Avoids circular dependency with AuthContext.
// Instead of importing AuthContext, we use a registered callback
// for session-cleared events (logout redirect).
// ──────────────────────────────────────────────

// Module-level callback for "session cleared" events (set by AuthContext)
let onSessionCleared: (() => void) | null = null;

/**
 * Register a callback to be invoked when the API client
 * determines the session is irrecoverably expired.
 * Called by AuthContext during initialization.
 */
export function registerSessionClearedCallback(cb: () => void): void {
  onSessionCleared = cb;
}

// ─── Single-Flight Refresh ───
// If multiple requests hit 401 simultaneously, only one refresh call executes.
// All others queue behind the same Promise.

let refreshPromise: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${API_BASE_URL}/api/mobile/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) return false;

    const data = await res.json();
    if (!data.success || !data.accessToken || !data.refreshToken) return false;

    await setAccessToken(data.accessToken);
    await setRefreshToken(data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

async function singleFlightRefresh(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = doRefresh().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

// ─── Core Fetch ───

interface ApiOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  /** Skip auth header (used for public endpoints like login/register) */
  skipAuth?: boolean;
  /** Skip automatic 401 refresh retry */
  skipRefresh?: boolean;
}

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  [key: string]: unknown;
}

async function baseFetch<T = unknown>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<ApiResponse<T>> {
  const { method = "GET", body, headers = {}, skipAuth = false } = options;

  const url = `${API_BASE_URL}${endpoint}`;

  const requestHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...headers,
  };

  // Attach Bearer token if available and not skipped
  if (!skipAuth) {
    const token = await getAccessToken();
    if (token) {
      requestHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const res = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const json = await res.json();

    if (!res.ok) {
      return {
        success: false,
        error: json.error || `Request failed with status ${res.status}`,
        ...json,
      };
    }

    return json as ApiResponse<T>;
  } catch (error: unknown) {
    clearTimeout(timeout);

    if (error instanceof Error && error.name === "AbortError") {
      return {
        success: false,
        error: "Request timed out. Please check your connection.",
      };
    }

    return {
      success: false,
      error: "Unable to connect. Please check your connection.",
    };
  }
}

/**
 * Make an authenticated API request with automatic 401 refresh.
 *
 * Flow:
 * 1. Send request with current access token
 * 2. If 401 → single-flight refresh → retry once
 * 3. If refresh fails → clear auth data → trigger session-cleared callback
 */
export async function api<T = unknown>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<ApiResponse<T>> {
  const result = await baseFetch<T>(endpoint, options);

  // If not a 401, or auth is skipped, or refresh is skipped, return as-is
  if (
    result.success ||
    options.skipAuth ||
    options.skipRefresh ||
    result.error !== "Unauthorized"
  ) {
    // Check for the specific 401 error pattern
    const isUnauthorized =
      !result.success &&
      (result.error === "Unauthorized" ||
        result.error?.includes("Unauthorized"));

    if (!isUnauthorized) {
      return result;
    }
  }

  // Attempt single-flight refresh
  const refreshed = await singleFlightRefresh();

  if (refreshed) {
    // Retry original request once with new token
    return baseFetch<T>(endpoint, { ...options, skipRefresh: true });
  }

  // Refresh failed — session is irrecoverable
  await clearAuthData();
  onSessionCleared?.();

  return {
    success: false,
    error: "Your session has expired. Please log in again.",
  };
}

api.get = function <T = unknown>(
  endpoint: string,
  options?: Omit<ApiOptions, "method">
): Promise<ApiResponse<T>> {
  return api<T>(endpoint, { ...options, method: "GET" });
};

api.post = function <T = unknown>(
  endpoint: string,
  body?: unknown,
  options?: Omit<ApiOptions, "method" | "body">
): Promise<ApiResponse<T>> {
  return api<T>(endpoint, { ...options, method: "POST", body });
};

api.put = function <T = unknown>(
  endpoint: string,
  body?: unknown,
  options?: Omit<ApiOptions, "method" | "body">
): Promise<ApiResponse<T>> {
  return api<T>(endpoint, { ...options, method: "PUT", body });
};

api.patch = function <T = unknown>(
  endpoint: string,
  body?: unknown,
  options?: Omit<ApiOptions, "method" | "body">
): Promise<ApiResponse<T>> {
  return api<T>(endpoint, { ...options, method: "PATCH", body });
};

api.delete = function <T = unknown>(
  endpoint: string,
  options?: Omit<ApiOptions, "method">
): Promise<ApiResponse<T>> {
  return api<T>(endpoint, { ...options, method: "DELETE" });
};

/**
 * Make a public API request (no auth header).
 */
export async function publicApi<T = unknown>(
  endpoint: string,
  options: Omit<ApiOptions, "skipAuth"> = {}
): Promise<ApiResponse<T>> {
  return baseFetch<T>(endpoint, { ...options, skipAuth: true });
}
