import { NextResponse } from "next/server";
import { processReminders } from "@/lib/reminder-engine";

/**
 * GET /api/cron/process-reminders
 *
 * Server-side cron endpoint for the reminder engine.
 * Protected by CRON_SECRET — not accessible to normal users.
 *
 * Vercel Cron config: vercel.json → { "path": "/api/cron/process-reminders", "schedule": "* * * * *" }
 * Local testing: curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/process-reminders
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

    // ─── Run the reminder engine ───
    const summary = await processReminders();

    return NextResponse.json(summary);
  } catch (error) {
    console.error("Cron process-reminders error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Cron execution failed",
      },
      { status: 500 }
    );
  }
}
