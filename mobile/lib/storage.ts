import * as SecureStore from "expo-secure-store";

// ──────────────────────────────────────────────
// Secure Storage Abstraction
//
// Uses expo-secure-store for all sensitive data.
// DO NOT use AsyncStorage for tokens.
// ──────────────────────────────────────────────

const KEYS = {
  ACCESS_TOKEN: "medicare_access_token",
  REFRESH_TOKEN: "medicare_refresh_token",
  USER: "medicare_user",
} as const;

// ─── Access Token ───

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEYS.ACCESS_TOKEN);
}

export async function setAccessToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, token);
}

export async function removeAccessToken(): Promise<void> {
  await SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN);
}

// ─── Refresh Token ───

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEYS.REFRESH_TOKEN);
}

export async function setRefreshToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(KEYS.REFRESH_TOKEN, token);
}

export async function removeRefreshToken(): Promise<void> {
  await SecureStore.deleteItemAsync(KEYS.REFRESH_TOKEN);
}

// ─── User Data ───

export async function getStoredUser(): Promise<Record<string, unknown> | null> {
  const raw = await SecureStore.getItemAsync(KEYS.USER);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function setStoredUser(user: Record<string, unknown>): Promise<void> {
  await SecureStore.setItemAsync(KEYS.USER, JSON.stringify(user));
}

export async function removeStoredUser(): Promise<void> {
  await SecureStore.deleteItemAsync(KEYS.USER);
}

// ─── Clear All Auth Data ───

export async function clearAuthData(): Promise<void> {
  await Promise.all([
    removeAccessToken(),
    removeRefreshToken(),
    removeStoredUser(),
  ]);
}
