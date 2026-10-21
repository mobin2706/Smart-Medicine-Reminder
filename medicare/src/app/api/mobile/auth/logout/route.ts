import { NextResponse } from "next/server";
import { revokeRefreshToken } from "@/lib/mobile-auth";

/**
 * POST /api/mobile/auth/logout
 *
 * Revoke the refresh token (best effort).
 * The mobile client should also clear its SecureStore tokens.
 */
export async function POST(request: Request) {
  try {
    let refreshToken: string | null = null;
    try {
      const body = await request.json();
      refreshToken = body.refreshToken || null;
    } catch {
      // No body — that's fine, best effort logout
    }

    if (refreshToken) {
      await revokeRefreshToken(refreshToken);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("POST /api/mobile/auth/logout error:", error);
    // Still return success — logout should never fail from the client's perspective
    return NextResponse.json({ success: true });
  }
}
