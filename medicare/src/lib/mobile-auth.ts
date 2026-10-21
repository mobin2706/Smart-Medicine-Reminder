import { SignJWT, jwtVerify } from "jose";
import { randomBytes, createHash } from "crypto";
import { prisma } from "@/lib/prisma";

// ──────────────────────────────────────────────
// MediCare Mobile Auth — JWT & Refresh Token Helpers
//
// Access tokens: short-lived JWTs (15 min) with iss/aud/type validation.
// Refresh tokens: 30-day, stored as SHA-256 hash in DB, rotated atomically.
//
// NEVER import this file from the mobile app — server-side only.
// ──────────────────────────────────────────────

const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY_DAYS = 30;

function getJwtSecret(): Uint8Array {
  const secret = process.env.MOBILE_JWT_SECRET;
  if (!secret) {
    throw new Error("MOBILE_JWT_SECRET environment variable is not set");
  }
  return new TextEncoder().encode(secret);
}

// ─── Access Token ───

export interface AccessTokenPayload {
  sub: string; // userId
  role: string;
  type: "access";
  iss: "medicare";
  aud: "mobile";
}

/**
 * Create a signed access token for a mobile user.
 */
export async function createAccessToken(user: {
  id: string;
  role: string;
}): Promise<string> {
  return new SignJWT({
    sub: user.id,
    role: user.role,
    type: "access",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRY)
    .setIssuer("medicare")
    .setAudience("mobile")
    .sign(getJwtSecret());
}

/**
 * Verify and decode an access token.
 * Validates signature, expiry, issuer, audience, and type claim.
 */
export async function verifyAccessToken(
  token: string
): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      issuer: "medicare",
      audience: "mobile",
    });

    // Verify type claim
    if (payload.type !== "access") {
      return null;
    }

    if (!payload.sub || !payload.role) {
      return null;
    }

    return {
      sub: payload.sub,
      role: payload.role as string,
      type: "access",
      iss: "medicare",
      aud: "mobile",
    };
  } catch {
    return null;
  }
}

// ─── Refresh Token ───

/**
 * Hash a raw refresh token using SHA-256.
 */
function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Create a refresh token for a user.
 * Generates a random token, stores its hash in the database.
 * Returns the raw token (send to client) — the hash is never exposed.
 */
export async function createRefreshToken(userId: string): Promise<string> {
  const rawToken = randomBytes(48).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  );

  await prisma.mobileRefreshToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  return rawToken;
}

/**
 * Rotate a refresh token atomically.
 *
 * 1. Hash the incoming raw token
 * 2. Find the matching DB record (not revoked, not expired)
 * 3. In a single transaction: revoke old token + create new token
 * 4. Return the new raw token and the userId
 *
 * Uses Prisma's conditional update (where + revokedAt: null) for atomicity —
 * if two concurrent requests try to rotate the same token, only one succeeds.
 */
export async function rotateRefreshToken(
  rawToken: string
): Promise<{ rawToken: string; userId: string } | null> {
  const tokenHash = hashToken(rawToken);

  // Find the existing token — must be valid
  const existing = await prisma.mobileRefreshToken.findUnique({
    where: { tokenHash },
  });

  if (!existing) return null;
  if (existing.revokedAt) return null;
  if (existing.expiresAt < new Date()) return null;

  // Generate new token
  const newRawToken = randomBytes(48).toString("hex");
  const newTokenHash = hashToken(newRawToken);
  const newExpiresAt = new Date(
    Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  );

  // Atomic rotation: revoke old + create new in a single transaction
  // The conditional update on revokedAt ensures only one caller can succeed
  const result = await prisma.$transaction(async (tx) => {
    const revoked = await tx.mobileRefreshToken.updateMany({
      where: {
        id: existing.id,
        revokedAt: null, // Conditional: only if not already revoked
      },
      data: {
        revokedAt: new Date(),
      },
    });

    // If no rows were updated, another request already revoked this token
    if (revoked.count === 0) {
      return null;
    }

    await tx.mobileRefreshToken.create({
      data: {
        userId: existing.userId,
        tokenHash: newTokenHash,
        expiresAt: newExpiresAt,
      },
    });

    return { rawToken: newRawToken, userId: existing.userId };
  });

  return result;
}

/**
 * Revoke a refresh token (best effort — used during logout).
 */
export async function revokeRefreshToken(rawToken: string): Promise<void> {
  const tokenHash = hashToken(rawToken);
  try {
    await prisma.mobileRefreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  } catch {
    // Best effort — token may not exist or already be revoked
  }
}
