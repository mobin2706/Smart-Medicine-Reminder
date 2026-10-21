/**
 * MediCare Mobile — Typography
 *
 * Elderly-first: minimum 14px for labels, 16px for body text.
 * Uses system fonts (San Francisco on iOS, Roboto on Android).
 */

export const Typography = {
  // ── Font Sizes ──
  size: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    "2xl": 24,
    "3xl": 28,
    "4xl": 32,
  },

  // ── Font Weights ──
  weight: {
    regular: "400" as const,
    medium: "500" as const,
    semibold: "600" as const,
    bold: "700" as const,
    extrabold: "800" as const,
  },

  // ── Line Heights ──
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.65,
  },

  // ── Presets ──
  heading1: {
    fontSize: 32,
    fontWeight: "800" as const,
    lineHeight: 40,
  },
  heading2: {
    fontSize: 24,
    fontWeight: "700" as const,
    lineHeight: 32,
  },
  heading3: {
    fontSize: 20,
    fontWeight: "700" as const,
    lineHeight: 28,
  },
  h1: {
    fontSize: 32,
    fontWeight: "800" as const,
    lineHeight: 40,
  },
  h2: {
    fontSize: 24,
    fontWeight: "700" as const,
    lineHeight: 32,
  },
  h3: {
    fontSize: 20,
    fontWeight: "700" as const,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    fontWeight: "400" as const,
    lineHeight: 24,
  },
  bodyLarge: {
    fontSize: 18,
    fontWeight: "400" as const,
    lineHeight: 26,
  },
  bodyBold: {
    fontSize: 16,
    fontWeight: "600" as const,
    lineHeight: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: "600" as const,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: "400" as const,
    lineHeight: 16,
  },
} as const;
