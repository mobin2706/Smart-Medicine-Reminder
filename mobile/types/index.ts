/**
 * MediCare Mobile — Client-Facing TypeScript Types
 *
 * These match the API response shapes from the Next.js backend.
 * They are NOT Prisma-generated types — they represent what the
 * mobile client receives and sends.
 */

// ── Enums ──

export type Role = "PATIENT" | "CAREGIVER" | "ADMIN";

export type MedicineType =
  | "TABLET"
  | "CAPSULE"
  | "SYRUP"
  | "INJECTION"
  | "DROPS"
  | "OTHER";

export type MedicineLogStatus =
  | "PENDING"
  | "TAKEN"
  | "SNOOZED"
  | "MISSED"
  | "SKIPPED";

export type ConnectionStatus = "PENDING" | "ACTIVE" | "REJECTED";

export type NotificationType =
  | "MEDICINE_REMINDER"
  | "MISSED_MEDICINE"
  | "CAREGIVER_ALERT"
  | "CONNECTION_REQUEST"
  | "SYSTEM"
  | "PROMOTION";

// ── Models ──

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  profileImage?: string | null;
  timezone: string;
}

export interface Medicine {
  id: string;
  name: string;
  image?: string | null;
  type: MedicineType;
  dosage: string;
  frequency: string;
  instructions?: string | null;
  startDate: string;
  endDate?: string | null;
  isActive: boolean;
  schedules?: MedicineSchedule[];
}

export interface MedicineSchedule {
  id: string;
  reminderTime: string; // "HH:mm"
  dayOfWeek?: number | null; // 0=Sun, 6=Sat, null=every day
  isActive: boolean;
}

export interface MedicineLog {
  id: string;
  medicineId: string;
  scheduledTime: string; // ISO string
  status: MedicineLogStatus;
  takenAt?: string | null;
  snoozedUntil?: string | null;
  skippedReason?: string | null;
  medicine?: {
    id: string;
    name: string;
    type: MedicineType;
    dosage: string;
    instructions?: string | null;
    image?: string | null;
  };
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  metadata?: Record<string, unknown> | null;
  medicineLogId?: string | null;
  createdAt: string;
}

export interface CaregiverConnection {
  id: string;
  patientId: string;
  caregiverId: string;
  relationship?: string | null;
  status: ConnectionStatus;
  connectedAt?: string | null;
  patient?: Pick<User, "id" | "name" | "email">;
  caregiver?: Pick<User, "id" | "name" | "email">;
}

export interface Promotion {
  id: string;
  title: string;
  description?: string | null;
  companyName: string;
  medicineName?: string | null;
  imageUrl?: string | null;
  label: string;
  startDate: string;
  endDate?: string | null;
  isActive: boolean;
  priority: number;
}

// ── API Response ──

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ── Auth ──

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  role: "PATIENT" | "CAREGIVER";
}

export interface AuthSession {
  user: User;
  token: string;
}

// ── Adherence Analytics ──

export interface AdherenceSummary {
  taken: number;
  missed: number;
  skipped: number;
  total: number;
  completionRate: number;
}
