import * as SecureStore from "expo-secure-store";

/**
 * MediCare Mobile — Secure Storage Abstraction
 *
 * Uses expo-secure-store for sensitive data (auth tokens).
 * Never stores tokens in AsyncStorage or plain text.
 *
 * Phase 1: Interface is ready. Real token management
 * will be implemented when backend auth is integrated.
 */

const TOKEN_KEY = "medicare_auth_token";
const USER_KEY = "medicare_user_data";

// ── Token Management ──

export async function getToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    console.warn("Failed to store auth token securely");
  }
}

export async function removeToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    console.warn("Failed to remove auth token");
  }
}

// ── User Data (non-sensitive session info) ──

export async function getStoredUser(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(USER_KEY);
  } catch {
    return null;
  }
}

export async function setStoredUser(userData: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(USER_KEY, userData);
  } catch {
    console.warn("Failed to store user data");
  }
}

export async function removeStoredUser(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(USER_KEY);
  } catch {
    console.warn("Failed to remove user data");
  }
}

// ── Clear all auth data ──

export async function clearAuthData(): Promise<void> {
  await removeToken();
  await removeStoredUser();
}
