/**
 * MediCare Mobile — Color Palette
 *
 * Matches the web application's brand identity:
 * - Primary: Medical Blue
 * - Secondary: Soft Teal
 * - Success: Green (Taken)
 * - Warning: Amber (Pending/Snoozed)
 * - Destructive: Red (Missed/Urgent)
 * - Slate: Neutral grays
 */

export const Colors = {
  // ── Primary: Medical Blue ──
  primary: {
    50: "#eff6ff",
    100: "#dbeafe",
    200: "#bfdbfe",
    300: "#93bbfd",
    400: "#60a5fa",
    500: "#3b82f6",
    600: "#2563eb",
    700: "#1d4ed8",
    800: "#1e40af",
    900: "#1e3a8a",
  },

  // ── Secondary: Soft Teal ──
  secondary: {
    50: "#f0fdfa",
    100: "#ccfbf1",
    200: "#99f6e4",
    300: "#5eead4",
    400: "#2dd4bf",
    500: "#14b8a6",
    600: "#0d9488",
    700: "#0f766e",
    800: "#115e59",
  },

  // ── Success: Green (Taken) ──
  success: {
    50: "#f0fdf4",
    100: "#dcfce7",
    200: "#bbf7d0",
    400: "#4ade80",
    500: "#22c55e",
    600: "#16a34a",
    700: "#15803d",
  },

  // ── Warning: Amber (Pending/Snoozed) ──
  warning: {
    50: "#fffbeb",
    100: "#fef3c7",
    200: "#fde68a",
    400: "#fbbf24",
    500: "#f59e0b",
    600: "#d97706",
    700: "#b45309",
  },

  // ── Destructive: Red (Missed/Urgent) ──
  destructive: {
    50: "#fef2f2",
    100: "#fee2e2",
    200: "#fecaca",
    400: "#f87171",
    500: "#ef4444",
    600: "#dc2626",
    700: "#b91c1c",
  },

  // ── Neutral: Slate ──
  slate: {
    50: "#f8fafc",
    100: "#f1f5f9",
    200: "#e2e8f0",
    300: "#cbd5e1",
    400: "#94a3b8",
    500: "#64748b",
    600: "#475569",
    700: "#334155",
    800: "#1e293b",
    900: "#0f172a",
  },

  // ── Absolute ──
  white: "#ffffff",
  black: "#000000",
  transparent: "transparent",

  // ── Semantic shortcuts ──
  background: "#f8fafc", // slate-50
  surface: "#ffffff",
  textPrimary: "#0f172a", // slate-900
  textSecondary: "#64748b", // slate-500
  textMuted: "#94a3b8", // slate-400
  border: "#e2e8f0", // slate-200
  borderFocused: "#2563eb", // primary-600

  // ── Aliases (used by Phase 2 screens) ──
  // "neutral" maps to "slate" palette
  neutral: {
    50: "#f8fafc",
    100: "#f1f5f9",
    200: "#e2e8f0",
    300: "#cbd5e1",
    400: "#94a3b8",
    500: "#64748b",
    600: "#475569",
    700: "#334155",
    800: "#1e293b",
    900: "#0f172a",
  },

  // "status" groups semantic status colors
  status: {
    success: "#22c55e", // success-500
    warning: "#f59e0b", // warning-500
    error: "#ef4444",   // destructive-500
    info: "#3b82f6",    // primary-500
  },
} as const;
