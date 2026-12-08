import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { setAuthCookies } from "@/lib/auth";
import {
  ForbiddenError,
  TooManyRequestsError,
  UnauthorizedError,
  withErrorHandler,
} from "@/lib/errors";
import {
  getRefreshExpiresIn,
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
} from "@/lib/jwt";
import { hashToken, verifyPassword } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validators/auth";

export const POST = withErrorHandler(async (req: Request) => {
  const body = await req.json();
  const { email, password } = loginSchema.parse(body);

  const ip = getClientIp(req);
  const rate = checkRateLimit(`login:${ip}:${email}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    throw new TooManyRequestsError(
      `Too many login attempts. Try again in ${rate.retryAfterSeconds} seconds.`,
      rate.retryAfterSeconds
    );
  }

  const user = await prisma.user.findUnique({
    where: { email },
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
  });

  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const isPasswordValid = await verifyPassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new UnauthorizedError("Invalid email or password");
  }

  if (!user.isActive) {
    throw new ForbiddenError("Your account has been deactivated. Contact an administrator.");
  }

  const jti = crypto.randomUUID();
  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken({ sub: user.id, email: user.email, role: user.role }),
    signRefreshToken({ sub: user.id, jti }),
  ]);

  const expiresAt = new Date(Date.now() + parseDurationToMs(getRefreshExpiresIn()));

  await prisma.refreshToken.create({
    data: {
      id: jti,
      tokenHash: hashToken(refreshToken),
      userId: user.id,
      expiresAt,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    actorEmail: user.email,
    action: "LOGIN",
    entityType: "USER",
    entityId: user.id,
    details: { role: user.role, ip },
  });

  const response = NextResponse.json(
    {
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          studentProfile: user.studentProfile,
        },
        accessToken,
        refreshToken,
      },
    },
    {
      status: 200,
      headers: {
        "X-RateLimit-Limit": String(rate.limit),
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    }
  );

  setAuthCookies(response, accessToken, refreshToken);
  return response;
});
