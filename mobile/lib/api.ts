import { Config } from "../constants/config";
import { getToken } from "./storage";
import type { ApiResponse } from "../types";

/**
 * MediCare Mobile — API Client
 *
 * Reusable fetch wrapper for communicating with the Next.js backend.
 * - Base URL from environment config
 * - JSON request/response
 * - Auth token injection (when available)
 * - Timeout handling
 * - Consistent error shape
 */

class ApiClient {
  private baseUrl: string;
  private timeout: number;

  constructor() {
    this.baseUrl = Config.API_URL;
    this.timeout = Config.REQUEST_TIMEOUT;
  }

  /**
   * Build headers with optional auth token
   */
  private async buildHeaders(
    extraHeaders?: Record<string, string>
  ): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...extraHeaders,
    };

    // Inject auth token if available
    const token = await getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    return headers;
  }

  /**
   * Core request method with timeout
   */
  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    extraHeaders?: Record<string, string>
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${path}`;
    const headers = await this.buildHeaders(extraHeaders);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error:
            data?.error ||
            data?.message ||
            `Request failed with status ${response.status}`,
        };
      }

      return data as ApiResponse<T>;
    } catch (error: unknown) {
      clearTimeout(timeoutId);

      if (error instanceof Error && error.name === "AbortError") {
        return {
          success: false,
          error: "Request timed out. Please check your internet connection.",
        };
      }

      return {
        success: false,
        error: "Unable to connect. Please check your internet connection.",
      };
    }
  }

  // ── Convenience Methods ──

  async get<T>(path: string): Promise<ApiResponse<T>> {
    return this.request<T>("GET", path);
  }

  async post<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>("POST", path, body);
  }

  async patch<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>("PATCH", path, body);
  }

  async del<T>(path: string): Promise<ApiResponse<T>> {
    return this.request<T>("DELETE", path);
  }
}

/** Singleton API client instance */
export const api = new ApiClient();
