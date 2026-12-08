import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import {
  clearAuthCookies,
  extractAccessToken,
  extractRefreshToken,
} from "@/lib/auth";
import { withErrorHandler } from "@/lib/errors";
import { verifyAccessToken } from "@/lib/jwt";
import { hashToken } from "@/lib/password";
import { logoutSchema } from "@/lib/validators/auth";

export const POST = withErrorHandler(async (req: Request) => {
  const rawBody = await req.json().catch(() => undefined);
  const parsedBody = logoutSchema.parse(rawBody);

  const refreshToken = extractRefreshToken(req, parsedBody?.refreshToken);
  if (refreshToken) {
    await prisma.refreshToken.updateMany({
      where: {
        tokenHash: hashToken(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  const accessToken = extractAccessToken(req);
  if (accessToken) {
    try {
      const payload = await verifyAccessToken(accessToken);
      await recordAuditLog({
        actorId: payload.sub,
        actorEmail: payload.email,
        action: "LOGOUT",
        entityType: "USER",
        entityId: payload.sub,
      });
    } catch {
      // Ignore expired/invalid access token during logout
    }
  }

  const response = NextResponse.json(
    {
      success: true,
      data: { message: "Logged out successfully" },
    },
    { status: 200 }
  );

  clearAuthCookies(response);
  return response;
});
