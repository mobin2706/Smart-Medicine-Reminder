/**
 * MediCare Mobile — App Configuration
 *
 * API_URL comes from EXPO_PUBLIC_API_URL environment variable.
 *
 * Development:
 *   Android emulator uses 10.0.2.2 to reach the host machine's localhost.
 *   Physical device: use your computer's local IP (e.g., 192.168.1.100).
 *   Both device and computer must be on the same Wi-Fi network.
 *
 * Production:
 *   Use your deployed backend domain (e.g., https://medicare.example.com).
 *
 * IMPORTANT: Never put DATABASE_URL, AUTH_SECRET, GEMINI_API_KEY,
 * or CRON_SECRET in mobile environment variables.
 */

const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL;

export const Config = {
  /** Base URL for all API calls to the MediCare backend */
  API_URL: ENV_API_URL || "http://10.0.2.2:3000",

  /** Request timeout in milliseconds */
  REQUEST_TIMEOUT: 15000,

  /** App name */
  APP_NAME: "MediCare",

  /** App version */
  APP_VERSION: "1.0.0",
} as const;
