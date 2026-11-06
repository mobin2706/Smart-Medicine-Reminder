import { NextResponse } from "next/server";
import { checkPushReceipts } from "@/lib/push-service";

/**
 * GET /api/cron/check-push-receipts
 *
 * Cron endpoint that checks Expo push receipts for delivery status.
 * Protected by CRON_SECRET — not accessible to normal users.
 *
 * Expo recommends checking receipts ~15 minutes after sending.
 *
 * Vercel Cron: runs every 5 minutes (see vercel.json)
 * Local testing: curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/check-push-receipts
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

    // ─── Check push receipts ───
    const summary = await checkPushReceipts();

    return NextResponse.json({
      success: true,
      ...summary,
    });
  } catch (error) {
    console.error("Cron check-push-receipts error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Push receipt check failed",
      },
      { status: 500 }
    );
  }
}
