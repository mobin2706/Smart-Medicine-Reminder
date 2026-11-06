/**
 * MediCare — Push Notification Service (Phase 3)
 *
 * Server-side Expo Push Service integration.
 * Handles:
 * - Queuing push deliveries for existing Notification records
 * - Sending push messages via Expo Push API
 * - Processing push receipts
 * - Disabling invalid/unregistered tokens
 *
 * PRIVACY: Push payloads contain generic content only.
 * No medication names, dosages, or health data in push bodies.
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

// ─── Send Pending Push Deliveries ───

export interface PushSendingSummary {
  sent: number;
  failed: number;
  invalidTokens: number;
  errors: string[];
}

/**
 * Process pending push deliveries in bounded batches.
 * Sends to Expo Push Service and stores ticket IDs for receipt checking.
 */
export async function sendPendingPushDeliveries(): Promise<PushSendingSummary> {
  const summary: PushSendingSummary = {
    sent: 0,
    failed: 0,
    invalidTokens: 0,
    errors: [],
  };

  // Fetch PENDING deliveries that are ready (no nextRetryAt or past nextRetryAt)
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
        select: { id: true, type: true },
      },
      mobilePushToken: {
        select: { id: true, expoPushToken: true },
      },
    },
    take: MAX_BATCH_SIZE,
    orderBy: { createdAt: "asc" },
  });

  if (pendingDeliveries.length === 0) return summary;

  // Build Expo push messages
  const messages: ExpoPushMessage[] = [];
  const deliveryMap = new Map<number, string>(); // message index → deliveryId

  for (let i = 0; i < pendingDeliveries.length; i++) {
    const delivery = pendingDeliveries[i];
    const token = delivery.mobilePushToken.expoPushToken;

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

    deliveryMap.set(messages.length - 1, delivery.id);
  }

  if (messages.length === 0) return summary;

  // Send in chunks (Expo SDK handles chunking, but we manage our batch)
  const chunks = expo.chunkPushNotifications(messages);

  for (const chunk of chunks) {
    try {
      const tickets: ExpoPushTicket[] = await expo.sendPushNotificationsAsync(chunk);

      // Map tickets back to deliveries
      for (let i = 0; i < tickets.length; i++) {
        const ticket = tickets[i];
        // Find the original message index in the unchunked array
        // We need to compute the offset for this chunk
        const chunkStartIndex = messages.indexOf(chunk[i]);
        const deliveryId = deliveryMap.get(chunkStartIndex) || deliveryMap.get(i);

        if (!deliveryId) continue;

        if (ticket.status === "ok") {
          await prisma.pushDelivery.update({
            where: { id: deliveryId },
            data: {
              status: "SENT",
              expoTicketId: ticket.id,
              attempts: { increment: 1 },
              lastAttemptAt: new Date(),
              nextRetryAt: null,
            },
          });
          summary.sent++;
        } else {
          // Error from Expo
          const errorCode = ticket.details?.error;

          if (errorCode === "DeviceNotRegistered") {
            // Find the delivery to get the token ID
            const delivery = pendingDeliveries.find((d) => d.id === deliveryId);
            if (delivery) {
              await disableInvalidToken(delivery.mobilePushToken.id, deliveryId);
            }
            summary.invalidTokens++;
          } else {
            // Retryable or permanent error
            const delivery = pendingDeliveries.find((d) => d.id === deliveryId);
            const attempts = (delivery?.attempts || 0) + 1;
            const isRetryable = attempts < MAX_RETRY_ATTEMPTS;

            await prisma.pushDelivery.update({
              where: { id: deliveryId },
              data: {
                status: isRetryable ? "PENDING" : "FAILED",
                attempts: { increment: 1 },
                lastAttemptAt: new Date(),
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

      // Mark all in this chunk as needing retry
      for (let i = 0; i < chunk.length; i++) {
        const chunkStartIndex = messages.indexOf(chunk[i]);
        const deliveryId = deliveryMap.get(chunkStartIndex) || deliveryMap.get(i);
        if (!deliveryId) continue;

        try {
          const delivery = pendingDeliveries.find((d) => d.id === deliveryId);
          const attempts = (delivery?.attempts || 0) + 1;

          await prisma.pushDelivery.update({
            where: { id: deliveryId },
            data: {
              attempts: { increment: 1 },
              lastAttemptAt: new Date(),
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
  }

  return summary;
}

// ─── Receipt Checking ───

export interface ReceiptCheckSummary {
  checked: number;
  delivered: number;
  failed: number;
  invalidTokens: number;
  errors: string[];
}

/**
 * Check push receipts for previously sent notifications.
 * Expo recommends checking receipts ~15 minutes after sending.
 */
export async function checkPushReceipts(): Promise<ReceiptCheckSummary> {
  const summary: ReceiptCheckSummary = {
    checked: 0,
    delivered: 0,
    failed: 0,
    invalidTokens: 0,
    errors: [],
  };

  // Find SENT deliveries with ticket IDs (sent > 1 minute ago for safety)
  const sentDeliveries = await prisma.pushDelivery.findMany({
    where: {
      status: "SENT",
      expoTicketId: { not: null },
      lastAttemptAt: {
        lte: new Date(Date.now() - 60_000), // At least 1 minute old
      },
    },
    take: MAX_BATCH_SIZE,
    orderBy: { lastAttemptAt: "asc" },
  });

  if (sentDeliveries.length === 0) return summary;

  // Build ticket ID map
  const ticketIdToDelivery = new Map<string, typeof sentDeliveries[0]>();
  const ticketIds: string[] = [];

  for (const delivery of sentDeliveries) {
    if (delivery.expoTicketId) {
      ticketIds.push(delivery.expoTicketId);
      ticketIdToDelivery.set(delivery.expoTicketId, delivery);
    }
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
          await prisma.pushDelivery.update({
            where: { id: delivery.id },
            data: {
              status: "DELIVERED",
              expoReceiptStatus: "ok",
            },
          });
          summary.delivered++;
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
    } catch (error) {
      summary.errors.push(
        error instanceof Error ? error.message : "Receipt check failed"
      );
    }
  }

  return summary;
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
