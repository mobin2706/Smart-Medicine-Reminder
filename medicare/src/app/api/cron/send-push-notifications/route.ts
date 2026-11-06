import { NextResponse } from "next/server";
import { sendPendingPushDeliveries } from "@/lib/push-service";

/**
 * GET /api/cron/send-push-notifications
 *
 * Cron endpoint that processes pending push deliveries.
 * Protected by CRON_SECRET — not accessible to normal users.
 *
 * Vercel Cron config: vercel.json → { "path": "/api/cron/send-push-notifications", "schedule": "* * * * *" }
 * Local testing: curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/send-push-notifications
 */
export async function GET(request: Request) {
  try {
    // ─── Authenticate cron request ───
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      console.error("CRON_SECRET is not configured");
      return NextResponse.json(
        { success: false, error: "Cron not configured" },
        { status: 500 }
      );
    }

    const authHeader = request.headers.get("authorization");
    const token = authHeader?.replace("Bearer ", "");

    if (token !== cronSecret) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // ─── Send pending push notifications ───
    const summary = await sendPendingPushDeliveries();

    return NextResponse.json({
      success: true,
      ...summary,
    });
  } catch (error) {
    console.error("Cron send-push-notifications error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Push notification dispatch failed",
      },
      { status: 500 }
    );
  }
}
