import type { Role } from "@prisma/client";

/**
 * Extended session user with role and id
 */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  profileImage?: string | null;
}

/**
 * Navigation item for role-based menus
 */
export interface NavItem {
  label: string;
  href: string;
  icon: string;
  badge?: number;
}

/**
 * API response wrapper
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/**
 * Stat card data shape
 */
export interface StatCardData {
  label: string;
  value: string | number;
  icon: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: "primary" | "success" | "warning" | "destructive" | "muted";
}
