/**
 * MediCare — Push Notification Service (Phase 3 — Hardened)
 *
 * Server-side Expo Push Service integration.
 * Handles:
 * - Queuing push deliveries for existing Notification records
 * - Atomic claiming to prevent duplicate sends from concurrent cron
 * - Sending push messages via Expo Push API
 * - Processing push receipts (with correct 15-minute delay)
 * - Disabling invalid/unregistered tokens
 * - Queue reconciliation for missed deliveries
 * - Account switching safety
 *
 * PRIVACY: Push payloads contain generic content only.
 * No medication names, dosages, or health data in push bodies.
 *
 * DELIVERY TERMINOLOGY:
 * - PENDING: Waiting for processing
 * - PROCESSING: Claimed by a dispatcher (lease-based)
 * - SENT: Successfully submitted to Expo and a ticket was received
 * - PROVIDER_ACCEPTED: A successful provider receipt was received
 * - FAILED: Permanent failure or maximum retries reached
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

const MAX_BATCH_SIZE = 100; // Expo recommends batches of 100
const MAX_RETRY_ATTEMPTS = 3;
const RETRY_BACKOFF_MS = [60_000, 300_000, 900_000]; // 1min, 5min, 15min
const PROCESSING_LEASE_MS = 5 * 60 * 1000; // 5 minutes — abandon threshold
const RECEIPT_MIN_AGE_MS = 15 * 60 * 1000; // 15 minutes — Expo recommended delay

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
  CAREGIVER_ALERT: {
    title: "MediCare Alert",
    body: "You have a new caregiver alert. Open MediCare to view details.",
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
 * IDEMPOTENT: Uses unique(notificationId, mobilePushTokenId) — duplicate calls are safe.
 */
export async function queuePushDeliveries(
  notificationId: string,
  userId: string
): Promise<number> {
  // Find all active push tokens for this user
  const activeTokens = await prisma.mobilePushToken.findMany({
    where: {
      userId,
      isActive: true,
      disabledAt: null,
    },
    select: { id: true },
  });

  if (activeTokens.length === 0) return 0;

  let queued = 0;

  for (const token of activeTokens) {
    try {
      await prisma.pushDelivery.create({
        data: {
          notificationId,
          mobilePushTokenId: token.id,
          status: "PENDING",
        },
      });
      queued++;
    } catch (error: unknown) {
      // Handle unique constraint violation — already queued, that's fine
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        (error as { code: string }).code === "P2002"
      ) {
        continue;
      }
      // Log other errors but don't stop queuing
      console.error(`Failed to queue push for token ${token.id}:`, error);
    }
  }

  return queued;
}

// ─── Atomic Claim Helpers ───

/**
 * Atomically claim PENDING deliveries for processing.
 * Uses a conditional UPDATE with status check to ensure only one dispatcher
 * can claim each delivery — concurrent cron executions are safe.
 *
 * Returns the IDs of successfully claimed deliveries.
 */
async function claimPendingDeliveries(deliveryIds: string[]): Promise<string[]> {
  const now = new Date();
  const claimed: string[] = [];

  for (const id of deliveryIds) {
    try {
      // Atomic conditional update: only succeeds if status is still PENDING
      const result = await prisma.pushDelivery.updateMany({
        where: {
          id,
          status: "PENDING",
        },
        data: {
          status: "PROCESSING",
          claimedAt: now,
        },
      });

      if (result.count > 0) {
        claimed.push(id);
      }
    } catch {
      // If update fails, another process claimed it — skip
    }
  }

  return claimed;
}

/**
 * Recover abandoned PROCESSING deliveries whose lease has expired.
 * This handles the case where a dispatcher claimed deliveries but crashed
 * before completing the send.
 */
async function recoverAbandonedClaims(): Promise<number> {
  const leaseExpiry = new Date(Date.now() - PROCESSING_LEASE_MS);

  const result = await prisma.pushDelivery.updateMany({
    where: {
      status: "PROCESSING",
      claimedAt: { lt: leaseExpiry },
    },
    data: {
      status: "PENDING",
      claimedAt: null,
    },
  });

  return result.count;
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
 * Uses atomic claiming to prevent duplicate sends from concurrent cron executions.
 *
 * Flow:
 * 1. Recover abandoned PROCESSING claims
 * 2. Fetch eligible PENDING deliveries
 * 3. Atomically claim them (PENDING → PROCESSING)
 * 4. Build Expo messages (only for claimed deliveries)
 * 5. Send to Expo (outside of any database transaction)
 * 6. Update status (PROCESSING → SENT or back to PENDING for retry)
 */
export async function sendPendingPushDeliveries(): Promise<PushSendingSummary> {
  const summary: PushSendingSummary = {
    sent: 0,
    failed: 0,
    invalidTokens: 0,
    recovered: 0,
    errors: [],
  };

  // Step 1: Recover abandoned claims
  try {
    summary.recovered = await recoverAbandonedClaims();
  } catch (error) {
    summary.errors.push(
      `Lease recovery: ${error instanceof Error ? error.message : "Unknown"}`
    );
  }

  // Step 2: Fetch eligible PENDING deliveries
  const pendingDeliveries = await prisma.pushDelivery.findMany({
    where: {
      status: "PENDING",
      attempts: { lt: MAX_RETRY_ATTEMPTS },
      OR: [
        { nextRetryAt: null },
        { nextRetryAt: { lte: new Date() } },
      ],
    },
    include: {
      notification: {
        select: { id: true, type: true, userId: true },
      },
      mobilePushToken: {
        select: { id: true, expoPushToken: true, userId: true, isActive: true },
      },
    },
    take: MAX_BATCH_SIZE,
    orderBy: { createdAt: "asc" },
  });

  if (pendingDeliveries.length === 0) return summary;

  // Step 3: Atomically claim deliveries
  const deliveryIds = pendingDeliveries.map((d) => d.id);
  const claimedIds = await claimPendingDeliveries(deliveryIds);

  if (claimedIds.length === 0) return summary;

  // Filter to only claimed deliveries
  const claimedDeliveries = pendingDeliveries.filter((d) =>
    claimedIds.includes(d.id)
  );

  // Step 4: Build Expo push messages
  const messages: ExpoPushMessage[] = [];
  const deliveryMap = new Map<number, (typeof claimedDeliveries)[0]>();

  for (const delivery of claimedDeliveries) {
    const token = delivery.mobilePushToken.expoPushToken;

    // SECURITY: Verify the delivery recipient still matches the token's current owner.
    // This prevents Account A's notifications from being sent to Account B
    // after a device switches accounts.
    if (delivery.notification.userId !== delivery.mobilePushToken.userId) {
      await prisma.pushDelivery.update({
        where: { id: delivery.id },
        data: {
          status: "FAILED",
          claimedAt: null,
          lastAttemptAt: new Date(),
          expoErrorMessage: "Token owner mismatch — delivery cancelled for security",
        },
      });
      summary.failed++;
      continue;
    }

    // Skip inactive tokens
    if (!delivery.mobilePushToken.isActive) {
      await prisma.pushDelivery.update({
        where: { id: delivery.id },
        data: {
          status: "INVALID_TOKEN",
          claimedAt: null,
          lastAttemptAt: new Date(),
          expoErrorMessage: "Token is inactive",
        },
      });
      summary.invalidTokens++;
      continue;
    }

    // Validate the push token format
    if (!Expo.isExpoPushToken(token)) {
      await disableInvalidToken(delivery.mobilePushToken.id, delivery.id);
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
          await prisma.pushDelivery.update({
            where: { id: delivery.id },
            data: {
              status: "SENT",
              expoTicketId: ticket.id,
              attempts: { increment: 1 },
              lastAttemptAt: new Date(),
              claimedAt: null,
              nextRetryAt: null,
            },
          });
          summary.sent++;
        } else {
          // Error from Expo
          const errorCode = ticket.details?.error;

          if (errorCode === "DeviceNotRegistered") {
            await disableInvalidToken(delivery.mobilePushToken.id, delivery.id);
            summary.invalidTokens++;
          } else {
            // Retryable or permanent error
            const attempts = (delivery.attempts || 0) + 1;
            const isRetryable = attempts < MAX_RETRY_ATTEMPTS;

            await prisma.pushDelivery.update({
              where: { id: delivery.id },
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
      // Network error or Expo service unavailable
      summary.errors.push(
        error instanceof Error ? error.message : "Push send failed"
      );

      // Release claims back to PENDING for retry
      for (let i = 0; i < chunk.length; i++) {
        const delivery = deliveryMap.get(globalMsgIdx + i);
        if (!delivery) continue;

        try {
          const attempts = (delivery.attempts || 0) + 1;

          await prisma.pushDelivery.update({
            where: { id: delivery.id },
            data: {
              status: "PENDING",
              attempts: { increment: 1 },
              lastAttemptAt: new Date(),
              claimedAt: null,
              nextRetryAt: new Date(
                Date.now() + (RETRY_BACKOFF_MS[attempts - 1] || RETRY_BACKOFF_MS[2])
              ),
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
  errors: string[];
}

/**
 * Check push receipts for previously sent notifications.
 * Expo recommends checking receipts ~15 minutes after sending.
 *
 * Uses receiptCheckedAt to avoid checking the same receipt repeatedly.
 * Missing receipts (Expo hasn't processed yet) are left in SENT status
 * for the next check cycle.
 */
export async function checkPushReceipts(): Promise<ReceiptCheckSummary> {
  const summary: ReceiptCheckSummary = {
    checked: 0,
    providerAccepted: 0,
    failed: 0,
    invalidTokens: 0,
    errors: [],
  };

  const receiptReadyThreshold = new Date(Date.now() - RECEIPT_MIN_AGE_MS);

  // Find SENT deliveries with ticket IDs that:
  // 1. Were sent at least 15 minutes ago (Expo guidance)
  // 2. Have not been receipt-checked yet, OR were checked > 15 min ago (for retry)
  const sentDeliveries = await prisma.pushDelivery.findMany({
    where: {
      status: "SENT",
      expoTicketId: { not: null },
      lastAttemptAt: {
        lte: receiptReadyThreshold,
      },
      OR: [
        { receiptCheckedAt: null },
        { receiptCheckedAt: { lte: receiptReadyThreshold } },
      ],
    },
    take: MAX_BATCH_SIZE,
    orderBy: { lastAttemptAt: "asc" },
  });

  if (sentDeliveries.length === 0) return summary;

  // Build ticket ID map
  const ticketIdToDelivery = new Map<string, (typeof sentDeliveries)[0]>();
  const ticketIds: string[] = [];

  for (const delivery of sentDeliveries) {
    if (delivery.expoTicketId) {
      ticketIds.push(delivery.expoTicketId);
      ticketIdToDelivery.set(delivery.expoTicketId, delivery);
    }
  }

  // Mark all as checked before fetching (prevents re-checking on next cycle)
  const checkedDeliveryIds = sentDeliveries
    .filter((d) => d.expoTicketId)
    .map((d) => d.id);

  if (checkedDeliveryIds.length > 0) {
    await prisma.pushDelivery.updateMany({
      where: { id: { in: checkedDeliveryIds } },
      data: { receiptCheckedAt: new Date() },
    });
  }

  // Fetch receipts from Expo
  const receiptChunks = expo.chunkPushNotificationReceiptIds(ticketIds);

  for (const chunk of receiptChunks) {
    try {
      const receipts = await expo.getPushNotificationReceiptsAsync(chunk);

      for (const [ticketId, receipt] of Object.entries(receipts)) {
        const delivery = ticketIdToDelivery.get(ticketId);
        if (!delivery) continue;

        summary.checked++;

        if (receipt.status === "ok") {
          // Provider accepted — but this does NOT guarantee device display
          await prisma.pushDelivery.update({
            where: { id: delivery.id },
            data: {
              status: "PROVIDER_ACCEPTED",
              expoReceiptStatus: "ok",
            },
          });
          summary.providerAccepted++;
        } else {
          // Error receipt
          const errorCode = receipt.details?.error;

          if (errorCode === "DeviceNotRegistered") {
            await disableInvalidToken(delivery.mobilePushTokenId, delivery.id);
            summary.invalidTokens++;
          } else {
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

      // Handle missing receipts: tickets in this chunk that Expo didn't return
      // a receipt for. Leave them in SENT status — they'll be retried next cycle.
      // (receiptCheckedAt is already set, but the 15-min OR condition allows re-check)
    } catch (error) {
      summary.errors.push(
        error instanceof Error ? error.message : "Receipt check failed"
      );
      // On Expo service failure, the receiptCheckedAt is already set.
      // The OR condition (receiptCheckedAt <= 15min ago) will allow retry next cycle.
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
 * This function:
 * 1. Finds recent eligible medication notifications (MEDICINE_REMINDER, MISSED_MEDICINE)
 * 2. Finds active device tokens for the notification recipient
 * 3. Creates missing PushDelivery records
 * 4. Uses unique constraint to avoid duplicates during concurrent execution
 *
 * SAFETY:
 * - Only processes patient medication notifications
 * - Verifies token ownership (userId match)
 * - Does not create duplicate Notification or MedicineLog records
 * - Does not affect MedicineLog state transitions
 * - Does not introduce caregiver push
 */
export async function reconcileMissingDeliveries(): Promise<ReconciliationSummary> {
  const summary: ReconciliationSummary = {
    reconciled: 0,
    errors: [],
  };

  try {
    // Find recent medication notifications (last 2 hours) that are eligible for push
    const recentCutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const eligibleNotifications = await prisma.notification.findMany({
      where: {
        type: { in: ["MEDICINE_REMINDER", "MISSED_MEDICINE"] },
        createdAt: { gte: recentCutoff },
      },
      select: {
        id: true,
        userId: true,
        pushDeliveries: {
          select: { mobilePushTokenId: true },
        },
      },
    });

    for (const notification of eligibleNotifications) {
      // Find active tokens for this notification's recipient
      const activeTokens = await prisma.mobilePushToken.findMany({
        where: {
          userId: notification.userId, // SECURITY: Only the notification recipient's tokens
          isActive: true,
          disabledAt: null,
        },
        select: { id: true },
      });

      if (activeTokens.length === 0) continue;

      // Find which tokens already have deliveries
      const existingTokenIds = new Set(
        notification.pushDeliveries.map((d) => d.mobilePushTokenId)
      );

      // Create missing deliveries
      for (const token of activeTokens) {
        if (existingTokenIds.has(token.id)) continue;

        try {
          await prisma.pushDelivery.create({
            data: {
              notificationId: notification.id,
              mobilePushTokenId: token.id,
              status: "PENDING",
            },
          });
          summary.reconciled++;
        } catch (error: unknown) {
          // Unique constraint violation — created by concurrent execution, that's fine
          if (
            error &&
            typeof error === "object" &&
            "code" in error &&
            (error as { code: string }).code === "P2002"
          ) {
            continue;
          }
          summary.errors.push(
            `Reconcile ${notification.id}/${token.id}: ${
              error instanceof Error ? error.message : "Unknown"
            }`
          );
        }
      }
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
 * 1. Cancel/fail all PENDING and PROCESSING deliveries for the old owner
 * 2. Reassign the token to the new owner
 *
 * This prevents Account A's notifications from being sent to Account B.
 *
 * Uses a transaction to ensure atomic ownership transfer.
 */
export async function transferTokenOwnership(
  expoPushToken: string,
  newUserId: string,
  platform: string
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    // Find the existing token registration
    const existingToken = await tx.mobilePushToken.findUnique({
      where: { expoPushToken },
      select: { id: true, userId: true },
    });

    if (existingToken && existingToken.userId !== newUserId) {
      // Token is being transferred — cancel outstanding deliveries for old owner
      await tx.pushDelivery.updateMany({
        where: {
          mobilePushTokenId: existingToken.id,
          status: { in: ["PENDING", "PROCESSING"] },
        },
        data: {
          status: "FAILED",
          claimedAt: null,
          expoErrorMessage: "Token ownership changed — delivery cancelled",
        },
      });
    }

    // Upsert the token with new owner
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

// ─── Token Management ───

/**
 * Disable an invalid/unregistered push token.
 * Marks the token as inactive and the delivery as INVALID_TOKEN.
 */
async function disableInvalidToken(
  tokenId: string,
  deliveryId: string
): Promise<void> {
  try {
    await prisma.$transaction([
      prisma.mobilePushToken.update({
        where: { id: tokenId },
        data: {
          isActive: false,
          disabledAt: new Date(),
        },
      }),
      prisma.pushDelivery.update({
        where: { id: deliveryId },
        data: {
          status: "INVALID_TOKEN",
          claimedAt: null,
          attempts: { increment: 1 },
          lastAttemptAt: new Date(),
          nextRetryAt: null,
        },
      }),
    ]);
  } catch (error) {
    console.error(`Failed to disable invalid token ${tokenId}:`, error);
  }
}
