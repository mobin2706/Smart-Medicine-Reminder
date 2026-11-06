/**
 * MediCare Reminder Engine
 *
 * Server-side business logic for generating dose occurrences,
 * processing snoozes, and marking missed doses.
 *
 * This module is independently testable — the cron route
 * merely calls processReminders() and returns the summary.
 */

import { prisma } from "@/lib/prisma";
import {
  REMINDER_ESCALATION_MINUTES,
  SCHEDULE_LOOKBACK_MINUTES,
  NOTIFICATION_EVENTS,
} from "@/lib/reminder-constants";
import { queuePushDeliveries } from "@/lib/push-service";

// ─── Types ───

export interface ProcessingSummary {
  success: boolean;
  processedSchedules: number;
  createdLogs: number;
  existingLogs: number;
  initialReminders: number;
  snoozesProcessed: number;
  missedLogs: number;
  notificationsCreated: number;
  caregiverAlertsCreated: number;
  pushDeliveriesQueued: number;
  errors: string[];
}

// ─── Main Entry Point ───

export async function processReminders(): Promise<ProcessingSummary> {
  const summary: ProcessingSummary = {
    success: true,
    processedSchedules: 0,
    createdLogs: 0,
    existingLogs: 0,
    initialReminders: 0,
    snoozesProcessed: 0,
    missedLogs: 0,
    notificationsCreated: 0,
    caregiverAlertsCreated: 0,
    pushDeliveriesQueued: 0,
    errors: [],
  };

  try {
    // A. Reconcile due schedule occurrences → create PENDING logs
    await reconcileDueOccurrences(summary);

    // D. Process expired snoozes → set back to PENDING + send reminder
    await processExpiredSnoozes(summary);

    // F–G. Mark expired PENDING doses as MISSED
    await processExpiredDoses(summary);
  } catch (error) {
    summary.success = false;
    summary.errors.push(
      error instanceof Error ? error.message : "Unknown engine error"
    );
  }

  return summary;
}

// ─── A–C: Reconcile Due Schedule Occurrences ───

async function reconcileDueOccurrences(
  summary: ProcessingSummary
): Promise<void> {
  const now = new Date();

  // Find all active medicines with active schedules
  const medicines = await prisma.medicine.findMany({
    where: {
      isActive: true,
      startDate: { lte: now },
      OR: [{ endDate: null }, { endDate: { gte: now } }],
    },
    include: {
      schedules: {
        where: { isActive: true },
      },
      user: {
        select: { id: true, timezone: true },
      },
    },
  });

  for (const medicine of medicines) {
    const userTimezone = medicine.user.timezone || "Asia/Kolkata";

    for (const schedule of medicine.schedules) {
      summary.processedSchedules++;

      try {
        // Calculate the concrete scheduled occurrence for today
        const occurrence = calculateOccurrence(
          schedule.reminderTime,
          schedule.dayOfWeek,
          userTimezone,
          now
        );

        if (!occurrence) continue; // Not due today or not yet due

        // Check if within the medicine's date range
        const medStart = new Date(medicine.startDate);
        medStart.setHours(0, 0, 0, 0);
        if (occurrence < medStart) continue;

        if (medicine.endDate) {
          const medEnd = new Date(medicine.endDate);
          medEnd.setHours(23, 59, 59, 999);
          if (occurrence > medEnd) continue;
        }

        // Try to create MedicineLog — unique constraint prevents duplicates
        const created = await createLogIfNotExists(
          medicine.id,
          occurrence,
          medicine.user.id,
          medicine.name,
          medicine.dosage,
          schedule.reminderTime,
          summary
        );

        if (created) {
          summary.createdLogs++;
          summary.initialReminders++;
          summary.notificationsCreated++;
        } else {
          summary.existingLogs++;
        }
      } catch (error) {
        summary.errors.push(
          `Schedule ${schedule.id}: ${error instanceof Error ? error.message : "Unknown error"}`
        );
      }
    }
  }
}

// ─── D–E: Process Expired Snoozes ───

async function processExpiredSnoozes(
  summary: ProcessingSummary
): Promise<void> {
  const now = new Date();

  // Find SNOOZED logs where snoozedUntil has passed
  const expiredSnoozes = await prisma.medicineLog.findMany({
    where: {
      status: "SNOOZED",
      snoozedUntil: { lte: now },
    },
    include: {
      medicine: {
        include: {
          user: { select: { id: true } },
        },
      },
    },
  });

  for (const log of expiredSnoozes) {
    try {
      // Set back to PENDING so it appears as an active reminder again
      await prisma.medicineLog.update({
        where: { id: log.id },
        data: {
          status: "PENDING",
          snoozedUntil: null,
        },
      });

      // Create snooze reminder notification (idempotent via eventKey)
      const eventKey = `${NOTIFICATION_EVENTS.SNOOZE_REMINDER}_${log.snoozedUntil?.toISOString()}`;
      await createNotificationIfNotExists(
        log.medicine.user.id,
        log.id,
        eventKey,
        "MEDICINE_REMINDER",
        "Snoozed Reminder",
        `Time to take ${log.medicine.name} (${log.medicine.dosage}). Your snooze has expired.`,
        summary
      );

      summary.snoozesProcessed++;
      summary.notificationsCreated++;
    } catch (error) {
      summary.errors.push(
        `Snooze ${log.id}: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }
}

// ─── F–H: Process Expired Doses → MISSED ───

async function processExpiredDoses(summary: ProcessingSummary): Promise<void> {
  const now = new Date();
  const escalationDeadline = new Date(
    now.getTime() - REMINDER_ESCALATION_MINUTES * 60 * 1000
  );

  // Find PENDING logs older than the escalation window
  const expiredPending = await prisma.medicineLog.findMany({
    where: {
      status: "PENDING",
      scheduledTime: { lt: escalationDeadline },
    },
    include: {
      medicine: {
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
  });

  for (const log of expiredPending) {
    try {
      await prisma.medicineLog.update({
        where: { id: log.id },
        data: { status: "MISSED" },
      });

      // Create MISSED notification for the patient (idempotent)
      await createNotificationIfNotExists(
        log.medicine.user.id,
        log.id,
        NOTIFICATION_EVENTS.MISSED_NOTIFICATION,
        "MISSED_MEDICINE",
        "Missed Medicine",
        `You missed ${log.medicine.name} (${log.medicine.dosage}) scheduled for ${formatTimeFromDate(log.scheduledTime, log.medicine.userId)}.`,
        summary
      );

      summary.missedLogs++;
      summary.notificationsCreated++;

      // ─── Phase 5: Caregiver Escalation ───
      // Find all ACTIVE caregivers for this patient
      const connections = await prisma.caregiverConnection.findMany({
        where: {
          patientId: log.medicine.user.id,
          status: "ACTIVE",
        },
        select: { caregiverId: true },
      });

      for (const conn of connections) {
        try {
          const created = await createNotificationIfNotExists(
            conn.caregiverId,
            log.id,
            NOTIFICATION_EVENTS.CAREGIVER_ALERT,
            "CAREGIVER_ALERT",
            "Missed Medicine Alert",
            `${log.medicine.user.name} missed ${log.medicine.name} (${log.medicine.dosage}) scheduled for ${formatTimeFromDate(log.scheduledTime, log.medicine.userId)}.`
          );
          if (created) {
            summary.caregiverAlertsCreated++;
          }
        } catch (cgError) {
          summary.errors.push(
            `CaregiverAlert ${conn.caregiverId}: ${cgError instanceof Error ? cgError.message : "Unknown"}`
          );
        }
      }
    } catch (error) {
      summary.errors.push(
        `Missed ${log.id}: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }
}

// ─── Helpers ───

/**
 * Calculate the concrete occurrence timestamp for a schedule entry.
 * Returns null if the schedule is not due yet or doesn't match today's day.
 */
function calculateOccurrence(
  reminderTime: string, // "HH:mm"
  dayOfWeek: number | null, // 0-6 or null (every day)
  timezone: string,
  now: Date
): Date | null {
  // Get the current date/time in the user's timezone
  const userNow = new Date(
    now.toLocaleString("en-US", { timeZone: timezone })
  );

  const userDayOfWeek = userNow.getDay();

  // Check if the schedule matches today's day
  if (dayOfWeek !== null && dayOfWeek !== userDayOfWeek) {
    return null;
  }

  // Parse the reminder time
  const [hours, minutes] = reminderTime.split(":").map(Number);

  // Build the occurrence in the user's local date context
  const userOccurrence = new Date(userNow);
  userOccurrence.setHours(hours, minutes, 0, 0);

  // Check if the occurrence is in the future (not yet due)
  if (userOccurrence > userNow) {
    return null;
  }

  // Check if within the lookback window
  const lookbackMs = SCHEDULE_LOOKBACK_MINUTES * 60 * 1000;
  const escalationMs = REMINDER_ESCALATION_MINUTES * 60 * 1000;
  // Allow processing if within escalation window (the dose could still be pending)
  if (userNow.getTime() - userOccurrence.getTime() > escalationMs) {
    return null; // Too old — already handled or will be missed
  }

  // Convert back to UTC for storage
  // We construct the UTC equivalent by computing offset
  const utcYear = userNow.getFullYear();
  const utcMonth = userNow.getMonth();
  const utcDate = userNow.getDate();

  // Create a date object at the user's local date + reminder time, then convert
  // We use a reliable approach: format the target date string and parse with timezone
  const dateStr = `${utcYear}-${String(utcMonth + 1).padStart(2, "0")}-${String(utcDate).padStart(2, "0")}T${reminderTime}:00`;

  // Create Date in the user's timezone
  const occurrence = zonedToUtc(dateStr, timezone);

  return occurrence;
}

/**
 * Convert a local datetime string to UTC Date.
 */
function zonedToUtc(localDateStr: string, timezone: string): Date {
  // Create a formatter that gives us the offset for the target timezone
  const date = new Date(localDateStr);

  // Get the UTC time by computing the difference between
  // the timezone's representation and UTC
  const utcStr = date.toLocaleString("en-US", { timeZone: "UTC" });
  const tzStr = date.toLocaleString("en-US", { timeZone: timezone });

  const utcDate = new Date(utcStr);
  const tzDate = new Date(tzStr);

  const offset = tzDate.getTime() - utcDate.getTime();

  return new Date(date.getTime() - offset);
}

/**
 * Create a MedicineLog if one doesn't already exist for this occurrence.
 * Uses the unique (medicineId, scheduledTime) constraint as a safety net.
 * Returns true if created, false if already existed.
 */
async function createLogIfNotExists(
  medicineId: string,
  scheduledTime: Date,
  userId: string,
  medicineName: string,
  dosage: string,
  reminderTimeStr: string,
  summary?: ProcessingSummary
): Promise<boolean> {
  try {
    // Check if already exists first (faster than catching unique constraint)
    const existing = await prisma.medicineLog.findUnique({
      where: {
        medicineId_scheduledTime: {
          medicineId,
          scheduledTime,
        },
      },
    });

    if (existing) return false;

    // Create the log
    const log = await prisma.medicineLog.create({
      data: {
        medicineId,
        scheduledTime,
        status: "PENDING",
      },
    });

    // Create initial reminder notification (idempotent via eventKey)
    await createNotificationIfNotExists(
      userId,
      log.id,
      NOTIFICATION_EVENTS.INITIAL_REMINDER,
      "MEDICINE_REMINDER",
      "Medicine Reminder",
      `Time to take ${medicineName} (${dosage}) — scheduled for ${formatTimeStr(reminderTimeStr)}.`,
      summary
    );

    return true;
  } catch (error: unknown) {
    // Handle unique constraint violation gracefully — treat as "already processed"
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code: string }).code === "P2002"
    ) {
      return false;
    }
    throw error;
  }
}

/**
 * Create a Notification if one doesn't already exist for this (logId, eventKey).
 */
async function createNotificationIfNotExists(
  userId: string,
  medicineLogId: string,
  eventKey: string,
  type: "MEDICINE_REMINDER" | "MISSED_MEDICINE" | "CAREGIVER_ALERT",
  title: string,
  message: string,
  summary?: ProcessingSummary
): Promise<boolean> {
  try {
    // Use the new 3-field unique: (userId, medicineLogId, eventKey)
    const existing = await prisma.notification.findUnique({
      where: {
        userId_medicineLogId_eventKey: {
          userId,
          medicineLogId,
          eventKey,
        },
      },
    });

    if (existing) return false;

    const notification = await prisma.notification.create({
      data: {
        userId,
        type,
        title,
        message,
        medicineLogId,
        eventKey,
        isRead: false,
      },
    });

    // ─── Phase 3: Queue push deliveries (best effort) ───
    // Only for medication-related notifications to patients
    if (type === "MEDICINE_REMINDER" || type === "MISSED_MEDICINE") {
      try {
        const queued = await queuePushDeliveries(notification.id, userId);
        if (summary) {
          summary.pushDeliveriesQueued += queued;
        }
      } catch (pushError) {
        // Push queuing failure must not block the reminder engine
        // The notification is already created — push can be retried
      }
    }

    return true;
  } catch (error: unknown) {
    // Handle unique constraint violation gracefully
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code: string }).code === "P2002"
    ) {
      return false;
    }
    throw error;
  }
}

/**
 * Format HH:mm string to 12-hour display.
 */
function formatTimeStr(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const displayH = h % 12 || 12;
  return `${displayH}:${m.toString().padStart(2, "0")} ${period}`;
}

/**
 * Format a Date to a display time string.
 * Falls back to UTC if timezone lookup fails.
 */
function formatTimeFromDate(date: Date, _userId: string): string {
  try {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return date.toISOString();
  }
}

// ─── On-Demand Reconciliation ───
// Safety net: ensures logs exist when pages load, even if cron hasn't run yet.

export async function reconcileForPatient(userId: string): Promise<void> {
  const now = new Date();

  const medicines = await prisma.medicine.findMany({
    where: {
      userId,
      isActive: true,
      startDate: { lte: now },
      OR: [{ endDate: null }, { endDate: { gte: now } }],
    },
    include: {
      schedules: { where: { isActive: true } },
      user: { select: { id: true, timezone: true } },
    },
  });

  for (const medicine of medicines) {
    const userTimezone = medicine.user.timezone || "Asia/Kolkata";

    for (const schedule of medicine.schedules) {
      const occurrence = calculateOccurrence(
        schedule.reminderTime,
        schedule.dayOfWeek,
        userTimezone,
        now
      );

      if (!occurrence) continue;

      const medStart = new Date(medicine.startDate);
      medStart.setHours(0, 0, 0, 0);
      if (occurrence < medStart) continue;

      if (medicine.endDate) {
        const medEnd = new Date(medicine.endDate);
        medEnd.setHours(23, 59, 59, 999);
        if (occurrence > medEnd) continue;
      }

      await createLogIfNotExists(
        medicine.id,
        occurrence,
        medicine.user.id,
        medicine.name,
        medicine.dosage,
        schedule.reminderTime
      );
    }
  }
}
