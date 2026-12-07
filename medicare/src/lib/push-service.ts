/**
 * MediCare — Push Notification Service (Phase 3 — Hardened)
 *
 * Server-side Expo Push Service integration.
 * Handles:
 * - Queuing push deliveries for existing Notification records
 * - Atomic claiming (FOR UPDATE SKIP LOCKED + lease) to prevent duplicate sends
 * - Lease recovery for abandoned PROCESSING deliveries
 * - Queue reconciliation for missed PushDelivery records
 * - Sending push messages via Expo Push API (outside DB transactions)
 * - Processing push receipts (15-minute delay, bounded retries, accurate statuses)
 * - Disabling invalid/unregistered tokens
 * - Transactional account switching ownership transfer & delivery cancellation
 *
 * PRIVACY: Push payloads contain generic content only.
 * No medication names, dosages, or health data in push bodies.
 *
 * DELIVERY TERMINOLOGY:
 * - PENDING: Waiting for processing
 * - PROCESSING: Claimed by a dispatcher (lease-based)
 * - SENT: Successfully submitted to Expo and a ticket was received
 * - PROVIDER_ACCEPTED: A successful provider receipt was received
 * - FAILED: Permanent failure, cancellation, or maximum retries reached
 * - INVALID_TOKEN: The registration is invalid or unregistered
 *
 * NOTE: An Expo ticket is not proof that a notification reached the device.
 * A successful provider receipt is not proof that it was displayed to the user.
 *
 * This file is SERVER-SIDE ONLY — never import from the mobile app.
 */

import { Expo, type ExpoPushMessage, type ExpoPushTicket } from "expo-server-sdk";
import { prisma } from "@/lib/prisma";

// ─── Expo Client (singleton) ───

const expo = new Expo();

// ─── Constants ───

export const MAX_BATCH_SIZE = 100; // Expo recommends batches of 100
export const MAX_RETRY_ATTEMPTS = 3;
export const RETRY_BACKOFF_MS = [60_000, 300_000, 900_000]; // 1min, 5min, 15min
export const PROCESSING_LEASE_MS = 5 * 60 * 1000; // 5 minutes — abandon threshold
export const RECEIPT_MIN_AGE_MS = 15 * 60 * 1000; // 15 minutes — Expo recommended delay
export const MAX_RECEIPT_CHECK_ATTEMPTS = 5; // Prevent infinite receipt polling
const RECONCILE_LOOKBACK_MS = 2 * 60 * 60 * 1000; // 2 hours

const ELIGIBLE_NOTIFICATION_TYPES = new Set(["MEDICINE_REMINDER", "MISSED_MEDICINE"]);
const PERMANENT_TICKET_ERRORS = new Set([
  "MessageTooBig",
  "InvalidCredentials",
  "MismatchSenderId",
]);

/** Generic notification content for privacy */
const PUSH_CONTENT = {
  MEDICINE_REMINDER: {
    title: "MediCare Reminder",
    body: "You have a scheduled medicine reminder. Open MediCare to view details.",
  },
  MISSED_MEDICINE: {
    title: "MediCare Alert",
    body: "You have a missed medicine alert. Open MediCare to view details.",
  },
  DEFAULT: {
    title: "MediCare",
    body: "You have a new notification. Open MediCare to view details.",
  },
} as const;

// ─── Queue Push Deliveries ───

/**
 * Queue push deliveries for a notification.
 * Creates PushDelivery records for each active push token belonging to the user.
 *
 * IDEMPOTENT: Uses unique(notificationId, mobilePushTokenId) via skipDuplicates.
 */
export async function queuePushDeliveries(
  notificationId: string,
  userId: string
): Promise<number> {
  const activeTokens = await prisma.mobilePushToken.findMany({
    where: {
      userId,
      isActive: true,
      disabledAt: null,
    },
    select: { id: true },
  });

  if (activeTokens.length === 0) return 0;

  const result = await prisma.pushDelivery.createMany({
    data: activeTokens.map((token) => ({
      notificationId,
      mobilePushTokenId: token.id,
      status: "PENDING",
    })),
    skipDuplicates: true,
  });

  return result.count;
}

// ─── Atomic Claim Helpers ───

/**
 * Atomically claim eligible PENDING deliveries for processing using
 * PostgreSQL row locking (FOR UPDATE SKIP LOCKED).
 *
 * Only one dispatcher can claim each delivery, and no transaction is held open
 * during subsequent network requests to Expo.
 */
async function claimPendingDeliveries(now: Date): Promise<string[]> {
  const claimedRows = await prisma.$queryRaw<{ id: string }[]>`
    UPDATE "PushDelivery"
    SET "status" = 'PROCESSING',
        "claimedAt" = ${now},
        "updatedAt" = ${now}
    WHERE "id" IN (
      SELECT "id"
      FROM "PushDelivery"
      WHERE "status" = 'PENDING'
        AND "attempts" < ${MAX_RETRY_ATTEMPTS}
        AND ("nextRetryAt" IS NULL OR "nextRetryAt" <= ${now})
      ORDER BY "createdAt" ASC
      LIMIT ${MAX_BATCH_SIZE}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id"
  `;

  return claimedRows.map((row) => row.id);
}

/**
 * Recover abandoned PROCESSING deliveries whose lease has expired.
 * - Rows with remaining retries return to PENDING.
 * - Rows that already exhausted MAX_RETRY_ATTEMPTS transition to FAILED.
 */
async function recoverAbandonedClaims(now: Date): Promise<number> {
  const leaseExpiry = new Date(now.getTime() - PROCESSING_LEASE_MS);
  const expiredWhere = {
    status: "PROCESSING",
    OR: [
      { claimedAt: { lt: leaseExpiry } },
      { claimedAt: null, updatedAt: { lt: leaseExpiry } },
    ],
  };

  const [retried, exhausted] = await prisma.$transaction([
    prisma.pushDelivery.updateMany({
      where: {
        ...expiredWhere,
        attempts: { lt: MAX_RETRY_ATTEMPTS },
      },
      data: {
        status: "PENDING",
        claimedAt: null,
      },
    }),
    prisma.pushDelivery.updateMany({
      where: {
        ...expiredWhere,
        attempts: { gte: MAX_RETRY_ATTEMPTS },
      },
      data: {
        status: "FAILED",
        claimedAt: null,
        nextRetryAt: null,
        expoErrorMessage: "Abandoned processing lease after maximum retry attempts",
      },
    }),
  ]);

  return retried.count + exhausted.count;
}

// ─── Send Pending Push Deliveries ───

export interface PushSendingSummary {
  sent: number;
  failed: number;
  invalidTokens: number;
  recovered: number;
  errors: string[];
}

/**
 * Process pending push deliveries in bounded batches.
 *
 * Flow:
 * 1. Recover abandoned PROCESSING claims
 * 2. Atomically claim eligible PENDING deliveries (PENDING → PROCESSING)
 * 3. Re-read claimed records with latest notification & token owner state
 * 4. Validate eligibility, recipient-owner match, token active state, and format
 * 5. Send to Expo (outside of any database transaction)
 * 6. Update status (PROCESSING → SENT, PENDING for retry, FAILED, or INVALID_TOKEN)
 */
export async function sendPendingPushDeliveries(): Promise<PushSendingSummary> {
  const summary: PushSendingSummary = {
    sent: 0,
    failed: 0,
    invalidTokens: 0,
    recovered: 0,
    errors: [],
  };

  const now = new Date();

  // Step 1: Recover abandoned claims
  try {
    summary.recovered = await recoverAbandonedClaims(now);
  } catch (error) {
    summary.errors.push(
      `Lease recovery: ${error instanceof Error ? error.message : "Unknown"}`
    );
  }

  // Step 2: Atomically claim PENDING deliveries
  const claimedIds = await claimPendingDeliveries(now);
  if (claimedIds.length === 0) return summary;

  // Step 3: Fetch latest state of claimed deliveries (fresh token owner & active status)
  const claimedDeliveries = await prisma.pushDelivery.findMany({
    where: {
      id: { in: claimedIds },
      status: "PROCESSING",
    },
    include: {
      notification: {
        select: {
          id: true,
          type: true,
          userId: true,
          user: { select: { role: true } },
        },
      },
      mobilePushToken: {
        select: {
          id: true,
          expoPushToken: true,
          userId: true,
          isActive: true,
          disabledAt: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  if (claimedDeliveries.length === 0) return summary;

  // Step 4: Validate and build Expo push messages
  const messages: ExpoPushMessage[] = [];
  const deliveryMap = new Map<number, (typeof claimedDeliveries)[0]>();

  for (const delivery of claimedDeliveries) {
    // Only patient medication notifications are eligible for Phase 3 push
    if (
      !ELIGIBLE_NOTIFICATION_TYPES.has(delivery.notification.type) ||
      delivery.notification.user.role !== "PATIENT"
    ) {
      await prisma.pushDelivery.updateMany({
        where: { id: delivery.id, status: "PROCESSING" },
        data: {
          status: "FAILED",
          claimedAt: null,
          nextRetryAt: null,
          lastAttemptAt: new Date(),
          expoErrorMessage: "Notification type or recipient not eligible for patient push",
        },
      });
      summary.failed++;
      continue;
    }

    // SECURITY: Verify delivery recipient still matches the token's current owner.
    if (delivery.notification.userId !== delivery.mobilePushToken.userId) {
      await prisma.pushDelivery.updateMany({
        where: { id: delivery.id, status: "PROCESSING" },
        data: {
          status: "FAILED",
          claimedAt: null,
          nextRetryAt: null,
          lastAttemptAt: new Date(),
          expoErrorMessage: "Token owner mismatch — delivery cancelled for security",
        },
      });
      summary.failed++;
      continue;
    }

    // Skip inactive/disabled tokens
    if (!delivery.mobilePushToken.isActive || delivery.mobilePushToken.disabledAt !== null) {
      await prisma.pushDelivery.updateMany({
        where: { id: delivery.id, status: "PROCESSING" },
        data: {
          status: "INVALID_TOKEN",
          claimedAt: null,
          nextRetryAt: null,
          lastAttemptAt: new Date(),
          expoErrorMessage: "Token is inactive",
        },
      });
      summary.invalidTokens++;
      continue;
    }

    const token = delivery.mobilePushToken.expoPushToken;

    // Validate the push token format
    if (!Expo.isExpoPushToken(token)) {
      await disableInvalidToken(delivery.mobilePushToken.id, delivery.id, {
        errorCode: "InvalidTokenFormat",
        errorMessage: "Malformed Expo push token",
      });
      summary.invalidTokens++;
      continue;
    }

    // Select privacy-safe content based on notification type
    const content =
      PUSH_CONTENT[delivery.notification.type as keyof typeof PUSH_CONTENT] ||
      PUSH_CONTENT.DEFAULT;

    const msgIdx = messages.length;
    messages.push({
      to: token,
      sound: "default",
      title: content.title,
      body: content.body,
      data: {
        notificationId: delivery.notification.id,
        screen: "schedule",
      },
      channelId: "medicine-reminders",
      priority: "high",
    });

    deliveryMap.set(msgIdx, delivery);
  }

  if (messages.length === 0) return summary;

  // Step 5: Send in chunks (outside of database transaction)
  const chunks = expo.chunkPushNotifications(messages);
  let globalMsgIdx = 0;

  for (const chunk of chunks) {
    try {
      const tickets: ExpoPushTicket[] = await expo.sendPushNotificationsAsync(chunk);

      // Step 6: Map tickets back to deliveries and update status
      for (let i = 0; i < tickets.length; i++) {
        const ticket = tickets[i];
        const delivery = deliveryMap.get(globalMsgIdx + i);
        if (!delivery) continue;

        if (ticket.status === "ok") {
          await prisma.pushDelivery.updateMany({
            where: { id: delivery.id, status: "PROCESSING" },
            data: {
              status: "SENT",
              expoTicketId: ticket.id,
              attempts: { increment: 1 },
              lastAttemptAt: new Date(),
              claimedAt: null,
              nextRetryAt: null,
              expoErrorCode: null,
              expoErrorMessage: null,
            },
          });
          summary.sent++;
        } else {
          const errorCode = ticket.details?.error;

          if (errorCode === "DeviceNotRegistered") {
            await disableInvalidToken(delivery.mobilePushToken.id, delivery.id, {
              errorCode,
              errorMessage: ticket.message || "DeviceNotRegistered",
            });
            summary.invalidTokens++;
          } else {
            const attempts = (delivery.attempts || 0) + 1;
            const isPermanent = Boolean(errorCode && PERMANENT_TICKET_ERRORS.has(errorCode));
            const isRetryable = !isPermanent && attempts < MAX_RETRY_ATTEMPTS;

            await prisma.pushDelivery.updateMany({
              where: { id: delivery.id, status: "PROCESSING" },
              data: {
                status: isRetryable ? "PENDING" : "FAILED",
                attempts: { increment: 1 },
                lastAttemptAt: new Date(),
                claimedAt: null,
                nextRetryAt: isRetryable
                  ? new Date(Date.now() + (RETRY_BACKOFF_MS[attempts - 1] || RETRY_BACKOFF_MS[2]))
                  : null,
                expoErrorCode: errorCode || null,
                expoErrorMessage: ticket.message || null,
              },
            });
            summary.failed++;
          }
        }
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Push send failed";
      summary.errors.push(errMsg);

      // Release claims back to PENDING (if retries remain) or FAILED
      for (let i = 0; i < chunk.length; i++) {
        const delivery = deliveryMap.get(globalMsgIdx + i);
        if (!delivery) continue;

        try {
          const attempts = (delivery.attempts || 0) + 1;
          const isRetryable = attempts < MAX_RETRY_ATTEMPTS;

          await prisma.pushDelivery.updateMany({
            where: { id: delivery.id, status: "PROCESSING" },
            data: {
              status: isRetryable ? "PENDING" : "FAILED",
              attempts: { increment: 1 },
              lastAttemptAt: new Date(),
              claimedAt: null,
              nextRetryAt: isRetryable
                ? new Date(Date.now() + (RETRY_BACKOFF_MS[attempts - 1] || RETRY_BACKOFF_MS[2]))
                : null,
              expoErrorMessage: errMsg,
            },
          });
        } catch {
          // Best effort
        }
      }
      summary.failed += chunk.length;
    }

    globalMsgIdx += chunk.length;
  }

  return summary;
}

// ─── Receipt Checking ───

export interface ReceiptCheckSummary {
  checked: number;
  providerAccepted: number;
  failed: number;
  invalidTokens: number;
  missingReceipts: number;
  errors: string[];
}

/**
 * Check push receipts for previously sent notifications.
 *
 * - Waits at least 15 minutes after submission (Expo guidance).
 * - Atomically reserves rows with receiptCheckedAt + receiptAttempts so overlapping
 *   runs never re-check the same receipt prematurely or repeatedly.
 * - Handles missing receipts and temporary Expo failures with bounded retries
 *   (MAX_RECEIPT_CHECK_ATTEMPTS).
 * - Transitions successful receipts to PROVIDER_ACCEPTED (not guaranteed device display).
 * - Disables DeviceNotRegistered tokens and marks delivery INVALID_TOKEN.
 */
export async function checkPushReceipts(): Promise<ReceiptCheckSummary> {
  const summary: ReceiptCheckSummary = {
    checked: 0,
    providerAccepted: 0,
    failed: 0,
    invalidTokens: 0,
    missingReceipts: 0,
    errors: [],
  };

  const now = new Date();
  const receiptReadyThreshold = new Date(now.getTime() - RECEIPT_MIN_AGE_MS);

  const candidates = await prisma.pushDelivery.findMany({
    where: {
      status: "SENT",
      expoTicketId: { not: null },
      lastAttemptAt: { lte: receiptReadyThreshold },
      receiptAttempts: { lt: MAX_RECEIPT_CHECK_ATTEMPTS },
      OR: [
        { receiptCheckedAt: null },
        { receiptCheckedAt: { lte: receiptReadyThreshold } },
      ],
    },
    take: MAX_BATCH_SIZE,
    orderBy: { lastAttemptAt: "asc" },
  });

  if (candidates.length === 0) return summary;

  // Atomically reserve each delivery before calling Expo
  const reserved: typeof candidates = [];
  for (const delivery of candidates) {
    if (!delivery.expoTicketId) continue;

    const claimResult = await prisma.pushDelivery.updateMany({
      where: {
        id: delivery.id,
        status: "SENT",
        receiptAttempts: { lt: MAX_RECEIPT_CHECK_ATTEMPTS },
        OR: [
          { receiptCheckedAt: null },
          { receiptCheckedAt: { lte: receiptReadyThreshold } },
        ],
      },
      data: {
        receiptCheckedAt: now,
        receiptAttempts: { increment: 1 },
      },
    });

    if (claimResult.count > 0) {
      reserved.push(delivery);
    }
  }

  if (reserved.length === 0) return summary;

  const ticketIdToDelivery = new Map<string, (typeof reserved)[0]>();
  const ticketIds: string[] = [];

  for (const delivery of reserved) {
    if (delivery.expoTicketId) {
      ticketIds.push(delivery.expoTicketId);
      ticketIdToDelivery.set(delivery.expoTicketId, delivery);
    }
  }

  const receiptChunks = expo.chunkPushNotificationReceiptIds(ticketIds);

  for (const chunk of receiptChunks) {
    try {
      const receipts = await expo.getPushNotificationReceiptsAsync(chunk);
      const returnedTicketIds = new Set<string>();

      for (const [ticketId, receipt] of Object.entries(receipts)) {
        returnedTicketIds.add(ticketId);
        const delivery = ticketIdToDelivery.get(ticketId);
        if (!delivery) continue;

        summary.checked++;

        if (receipt.status === "ok") {
          // Provider accepted — NOT proof of device display
          await prisma.pushDelivery.update({
            where: { id: delivery.id },
            data: {
              status: "PROVIDER_ACCEPTED",
              expoReceiptStatus: "ok",
              expoErrorCode: null,
              expoErrorMessage: null,
            },
          });
          summary.providerAccepted++;
        } else {
          const errorCode = receipt.details?.error;

          if (errorCode === "DeviceNotRegistered") {
            await disableInvalidToken(delivery.mobilePushTokenId, delivery.id, {
              isReceiptCheck: true,
              errorCode,
              errorMessage: receipt.message || "DeviceNotRegistered",
            });
            summary.invalidTokens++;
          } else {
            // Permanent receipt error from provider — do not retry indefinitely
            await prisma.pushDelivery.update({
              where: { id: delivery.id },
              data: {
                status: "FAILED",
                expoReceiptStatus: "error",
                expoErrorCode: errorCode || null,
                expoErrorMessage: receipt.message || null,
              },
            });
            summary.failed++;
          }
        }
      }

      // Handle missing receipts in this chunk safely with bounded retry
      for (const ticketId of chunk) {
        if (returnedTicketIds.has(ticketId)) continue;
        const delivery = ticketIdToDelivery.get(ticketId);
        if (!delivery) continue;

        summary.missingReceipts++;
        const currentAttempts = delivery.receiptAttempts + 1;

        if (currentAttempts >= MAX_RECEIPT_CHECK_ATTEMPTS) {
          await prisma.pushDelivery.update({
            where: { id: delivery.id },
            data: {
              status: "FAILED",
              expoErrorMessage: "Expo receipt unavailable after maximum check attempts",
            },
          });
          summary.failed++;
        }
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Receipt check failed";
      summary.errors.push(errMsg);

      // Temporary Expo failure: leave in SENT (with 15m receiptCheckedAt cooldown)
      // until MAX_RECEIPT_CHECK_ATTEMPTS is reached.
      for (const ticketId of chunk) {
        const delivery = ticketIdToDelivery.get(ticketId);
        if (!delivery) continue;

        const currentAttempts = delivery.receiptAttempts + 1;
        if (currentAttempts >= MAX_RECEIPT_CHECK_ATTEMPTS) {
          try {
            await prisma.pushDelivery.update({
              where: { id: delivery.id },
              data: {
                status: "FAILED",
                expoErrorMessage: errMsg,
              },
            });
            summary.failed++;
          } catch {
            // Best effort
          }
        }
      }
    }
  }

  return summary;
}

// ─── Queue Reconciliation ───

export interface ReconciliationSummary {
  reconciled: number;
  errors: string[];
}

/**
 * Reconcile missing PushDelivery records.
 *
 * Handles the failure scenario where:
 * 1. Notification was created successfully
 * 2. PushDelivery creation failed
 * 3. Next cron execution finds the Notification already exists
 * 4. PushDelivery is still missing
 *
 * SAFETY:
 * - Only processes eligible patient medication notifications (MEDICINE_REMINDER, MISSED_MEDICINE)
 * - Only pairs each notification with active tokens belonging to notification.userId
 * - Does not create duplicate Notification or MedicineLog records
 * - Does not affect MedicineLog state transitions
 * - Does not introduce caregiver push
 * - Uses skipDuplicates on unique(notificationId, mobilePushTokenId)
 */
export async function reconcileMissingDeliveries(): Promise<ReconciliationSummary> {
  const summary: ReconciliationSummary = {
    reconciled: 0,
    errors: [],
  };

  try {
    const recentCutoff = new Date(Date.now() - RECONCILE_LOOKBACK_MS);

    const eligibleNotifications = await prisma.notification.findMany({
      where: {
        type: { in: ["MEDICINE_REMINDER", "MISSED_MEDICINE"] },
        createdAt: { gte: recentCutoff },
        user: { role: "PATIENT" },
      },
      select: {
        id: true,
        userId: true,
        pushDeliveries: {
          select: { mobilePushTokenId: true },
        },
      },
    });

    if (eligibleNotifications.length === 0) return summary;

    // Fetch active tokens once per unique patient recipient
    const userIds = Array.from(new Set(eligibleNotifications.map((n) => n.userId)));
    const activeTokens = await prisma.mobilePushToken.findMany({
      where: {
        userId: { in: userIds },
        isActive: true,
        disabledAt: null,
      },
      select: { id: true, userId: true },
    });

    const tokensByUser = new Map<string, string[]>();
    for (const token of activeTokens) {
      const list = tokensByUser.get(token.userId) || [];
      list.push(token.id);
      tokensByUser.set(token.userId, list);
    }

    const missingDeliveries: {
      notificationId: string;
      mobilePushTokenId: string;
      status: string;
    }[] = [];

    for (const notification of eligibleNotifications) {
      const userTokenIds = tokensByUser.get(notification.userId);
      if (!userTokenIds || userTokenIds.length === 0) continue;

      const existingTokenIds = new Set(
        notification.pushDeliveries.map((d) => d.mobilePushTokenId)
      );

      for (const tokenId of userTokenIds) {
        if (!existingTokenIds.has(tokenId)) {
          missingDeliveries.push({
            notificationId: notification.id,
            mobilePushTokenId: tokenId,
            status: "PENDING",
          });
        }
      }
    }

    if (missingDeliveries.length > 0) {
      const res = await prisma.pushDelivery.createMany({
        data: missingDeliveries,
        skipDuplicates: true,
      });
      summary.reconciled = res.count;
    }
  } catch (error) {
    summary.errors.push(
      error instanceof Error ? error.message : "Reconciliation failed"
    );
  }

  return summary;
}

// ─── Account Switching Safety ───

/**
 * Handle push token ownership change when a device switches accounts.
 *
 * When Account B registers a token that previously belonged to Account A:
 * 1. Cancels all PENDING and PROCESSING deliveries for the old owner
 * 2. Reassigns the token to the new owner
 * 3. Never touches tokens belonging to either user on other devices
 */
export async function transferTokenOwnership(
  expoPushToken: string,
  newUserId: string,
  platform: string
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const existingToken = await tx.mobilePushToken.findUnique({
      where: { expoPushToken },
      select: { id: true, userId: true },
    });

    if (existingToken && existingToken.userId !== newUserId) {
      await tx.pushDelivery.updateMany({
        where: {
          mobilePushTokenId: existingToken.id,
          status: { in: ["PENDING", "PROCESSING"] },
        },
        data: {
          status: "FAILED",
          claimedAt: null,
          nextRetryAt: null,
          expoErrorMessage: "Token ownership changed — delivery cancelled",
        },
      });
    }

    await tx.mobilePushToken.upsert({
      where: { expoPushToken },
      update: {
        userId: newUserId,
        platform,
        isActive: true,
        lastSeenAt: new Date(),
        disabledAt: null,
      },
      create: {
        userId: newUserId,
        expoPushToken,
        platform,
        isActive: true,
        lastSeenAt: new Date(),
      },
    });
  });
}

/**
 * Deactivate a user's push token on a specific device (on logout)
 * and cancel any outstanding PENDING/PROCESSING deliveries for that token.
 * Does NOT affect tokens belonging to the same user on other devices.
 */
export async function deactivateTokenForUser(
  expoPushToken: string,
  userId: string
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const token = await tx.mobilePushToken.findFirst({
      where: {
        expoPushToken,
        userId,
      },
      select: { id: true },
    });

    if (!token) return;

    await tx.mobilePushToken.update({
      where: { id: token.id },
      data: {
        isActive: false,
        disabledAt: new Date(),
      },
    });

    await tx.pushDelivery.updateMany({
      where: {
        mobilePushTokenId: token.id,
        status: { in: ["PENDING", "PROCESSING"] },
      },
      data: {
        status: "FAILED",
        claimedAt: null,
        nextRetryAt: null,
        expoErrorMessage: "Token deactivated on logout",
      },
    });
  });
}

// ─── Token Management ───

interface DisableTokenOptions {
  isReceiptCheck?: boolean;
  errorCode?: string;
  errorMessage?: string;
}

/**
 * Disable an invalid/unregistered push token.
 * Marks the token as inactive and the delivery as INVALID_TOKEN.
 */
async function disableInvalidToken(
  tokenId: string,
  deliveryId: string,
  options: DisableTokenOptions = {}
): Promise<void> {
  try {
    const now = new Date();
    const deliveryUpdate = options.isReceiptCheck
      ? {
          status: "INVALID_TOKEN",
          claimedAt: null,
          nextRetryAt: null,
          expoReceiptStatus: "error",
          expoErrorCode: options.errorCode || "DeviceNotRegistered",
          expoErrorMessage: options.errorMessage || null,
        }
      : {
          status: "INVALID_TOKEN",
          claimedAt: null,
          attempts: { increment: 1 },
          lastAttemptAt: now,
          nextRetryAt: null,
          expoErrorCode: options.errorCode || "DeviceNotRegistered",
          expoErrorMessage: options.errorMessage || null,
        };

    await prisma.$transaction([
      prisma.mobilePushToken.update({
        where: { id: tokenId },
        data: {
          isActive: false,
          disabledAt: now,
        },
      }),
      prisma.pushDelivery.update({
        where: { id: deliveryId },
        data: deliveryUpdate,
      }),
    ]);
  } catch (error) {
    console.error(`Failed to disable invalid token ${tokenId}:`, error);
  }
}
