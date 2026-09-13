// ─── MediCare Reminder Engine Constants ───
// Centralised configuration for the reminder and dose logging system.

/**
 * Escalation window in minutes.
 * A PENDING dose becomes MISSED after this duration with no patient response.
 */
export const REMINDER_ESCALATION_MINUTES = 60;

/**
 * Allowed snooze durations in minutes.
 */
export const SNOOZE_DURATIONS = [5, 10, 15, 30] as const;
export type SnoozeDuration = (typeof SNOOZE_DURATIONS)[number];

/**
 * How far back (in minutes) the cron should look for due occurrences.
 * Ensures a 9:00 AM dose is still created if the cron runs at 9:03 AM.
 */
export const SCHEDULE_LOOKBACK_MINUTES = 10;

/**
 * Notification event keys — used with (userId, medicineLogId, eventKey)
 * to form the unique constraint for per-recipient idempotency.
 */
export const NOTIFICATION_EVENTS = {
  INITIAL_REMINDER: "INITIAL_REMINDER",
  SNOOZE_REMINDER: "SNOOZE_REMINDER",
  MISSED_NOTIFICATION: "MISSED_NOTIFICATION",
  CAREGIVER_ALERT: "CAREGIVER_ALERT",
} as const;

/**
 * Valid MedicineLog state transitions.
 * Key = current status, Value = array of allowed next statuses.
 */
export const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["TAKEN", "SNOOZED", "SKIPPED", "MISSED"],
  SNOOZED: ["TAKEN", "SKIPPED", "MISSED", "PENDING"],
};

/**
 * Final states — no further transitions allowed from patient actions.
 */
export const FINAL_STATES = ["TAKEN", "SKIPPED", "MISSED"] as const;

/**
 * Check if a state transition is valid.
 */
export function isValidTransition(
  currentStatus: string,
  newStatus: string
): boolean {
  const allowed = VALID_TRANSITIONS[currentStatus];
  if (!allowed) return false;
  return allowed.includes(newStatus);
}

/**
 * Check if a status is final (no further transitions allowed).
 */
export function isFinalState(status: string): boolean {
  return FINAL_STATES.includes(status as (typeof FINAL_STATES)[number]);
}
