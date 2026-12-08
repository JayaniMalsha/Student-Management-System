import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearAuthCookies, extractRefreshToken, setAuthCookies } from "@/lib/auth";
import {
  TooManyRequestsError,
  UnauthorizedError,
  withErrorHandler,
} from "@/lib/errors";
import {
  getRefreshExpiresIn,
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "@/lib/jwt";
import { hashToken } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { refreshSchema } from "@/lib/validators/auth";

export const POST = withErrorHandler(async (req: Request) => {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`refresh:${ip}`, 30, 15 * 60 * 1000);
  if (!rate.allowed) {
    throw new TooManyRequestsError(
      `Too many token refresh requests. Try again in ${rate.retryAfterSeconds} seconds.`,
      rate.retryAfterSeconds
    );
  }

  const rawBody = await req.json().catch(() => undefined);
  const parsedBody = refreshSchema.parse(rawBody);
  const token = extractRefreshToken(req, parsedBody?.refreshToken);

  if (!token) {
    throw new UnauthorizedError("Refresh token is missing");
  }

  let payload;
  try {
    payload = await verifyRefreshToken(token);
  } catch {
    throw new UnauthorizedError("Invalid or expired refresh token");
  }

  const tokenHash = hashToken(token);
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          studentProfile: {
            select: {
              id: true,
              studentCode: true,
              firstName: true,
              lastName: true,
              department: true,
              yearLevel: true,
              status: true,
            },
          },
        },
      },
    },
  });

  if (!storedToken) {
    throw new UnauthorizedError("Refresh token not recognized");
  }

  if (storedToken.revokedAt !== null) {
    // Possible token reuse attack — revoke all active refresh tokens for this user
    await prisma.refreshToken.updateMany({
      where: { userId: storedToken.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const res = NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Refresh token has been revoked. Please sign in again.",
        },
      },
      { status: 401 }
    );
    clearAuthCookies(res);
    return res;
  }

  if (storedToken.expiresAt < new Date() || !storedToken.user.isActive) {
    throw new UnauthorizedError("Refresh token expired or user inactive");
  }

  if (storedToken.userId !== payload.sub) {
    throw new UnauthorizedError("Token subject mismatch");
  }

  const newJti = crypto.randomUUID();
  const [newAccessToken, newRefreshToken] = await Promise.all([
    signAccessToken({
      sub: storedToken.user.id,
      email: storedToken.user.email,
      role: storedToken.user.role,
    }),
    signRefreshToken({
      sub: storedToken.user.id,
      jti: newJti,
    }),
  ]);

  const newExpiresAt = new Date(Date.now() + parseDurationToMs(getRefreshExpiresIn()));

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        id: newJti,
        tokenHash: hashToken(newRefreshToken),
        userId: storedToken.user.id,
        expiresAt: newExpiresAt,
      },
    }),
  ]);

  const response = NextResponse.json(
    {
      success: true,
      data: {
        user: {
          id: storedToken.user.id,
          email: storedToken.user.email,
          role: storedToken.user.role,
          studentProfile: storedToken.user.studentProfile,
        },
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      },
    },
    { status: 200 }
  );

  setAuthCookies(response, newAccessToken, newRefreshToken);
  return response;
});
