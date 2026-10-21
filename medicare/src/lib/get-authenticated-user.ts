import { auth } from "@/lib/auth";
import { verifyAccessToken } from "@/lib/mobile-auth";
import { prisma } from "@/lib/prisma";

// ──────────────────────────────────────────────
// Unified Authentication Helper
//
// Resolves the authenticated user from EITHER:
//   1. Mobile Bearer token (Authorization header)
//   2. Web Auth.js session (cookie-based)
//
// This allows existing API routes to serve both clients
// without duplicating endpoints or weakening authorization.
// ──────────────────────────────────────────────

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: string;
  profileImage?: string | null;
}

/**
 * Get the authenticated user from a request.
 *
 * Resolution order:
 *   1. Check for Authorization: Bearer <token> → verify mobile JWT
 *   2. Fall back to auth() → Auth.js session (web cookies)
 *
 * Returns null if neither method provides a valid identity.
 *
 * IMPORTANT: This function does NOT check roles or ownership.
 * The calling API route must still enforce its own authorization rules.
 */
export async function getAuthenticatedUser(
  request?: Request
): Promise<AuthenticatedUser | null> {
  // ── 1. Try mobile Bearer token ──
  if (request) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7);
      const payload = await verifyAccessToken(token);

      if (payload?.sub) {
        // Fetch fresh user data from DB to ensure it's still valid
        const user = await prisma.user.findUnique({
          where: { id: payload.sub },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            profileImage: true,
          },
        });

        if (user) {
          return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            profileImage: user.profileImage,
          };
        }
      }

      // Bearer token was present but invalid — don't fall through to cookies
      // This prevents a mobile request with a bad token from accidentally
      // using a browser session that might be present.
      return null;
    }
  }

  // ── 2. Fall back to Auth.js session (web) ──
  const session = await auth();
  if (session?.user?.id) {
    return {
      id: session.user.id,
      name: session.user.name ?? "",
      email: session.user.email ?? "",
      role: session.user.role,
      profileImage: session.user.profileImage,
    };
  }

  return null;
}
