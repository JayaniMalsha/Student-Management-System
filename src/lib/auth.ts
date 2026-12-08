import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getAccessExpiresIn,
  getRefreshExpiresIn,
  parseDurationToMs,
  verifyAccessToken,
  type AccessTokenPayload,
} from "@/lib/jwt";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";

export const ACCESS_COOKIE_NAME = "sms_access_token";
export const REFRESH_COOKIE_NAME = "sms_refresh_token";

function isCookieSecure(): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return process.env.NODE_ENV === "production";
}

export function setAuthCookies(
  response: NextResponse,
  accessToken: string,
  refreshToken: string
): void {
  const secure = isCookieSecure();
  const accessMaxAge = Math.floor(parseDurationToMs(getAccessExpiresIn()) / 1000);
  const refreshMaxAge = Math.floor(parseDurationToMs(getRefreshExpiresIn()) / 1000);

  response.cookies.set(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: accessMaxAge,
  });

  response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: refreshMaxAge,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  const secure = isCookieSecure();
  response.cookies.set(ACCESS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(REFRESH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
}

function parseCookieHeader(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return undefined;
}

export function extractAccessToken(req: Request): string | undefined {
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return parseCookieHeader(req.headers.get("cookie"), ACCESS_COOKIE_NAME);
}

export function extractRefreshToken(req: Request, bodyToken?: string): string | undefined {
  if (bodyToken && bodyToken.trim()) {
    return bodyToken.trim();
  }
  return parseCookieHeader(req.headers.get("cookie"), REFRESH_COOKIE_NAME);
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
  isActive: boolean;
  studentId?: string;
}

export async function requireAuth(
  req: Request,
  allowedRoles?: Role[]
): Promise<AuthenticatedUser> {
  const token = extractAccessToken(req);
  if (!token) {
    throw new UnauthorizedError("Access token is missing");
  }

  let payload: AccessTokenPayload;
  try {
    payload = await verifyAccessToken(token);
  } catch {
    throw new UnauthorizedError("Invalid or expired access token");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      studentProfile: {
        select: { id: true },
      },
    },
  });

  if (!user || !user.isActive) {
    throw new UnauthorizedError("User account is inactive or does not exist");
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new ForbiddenError("Insufficient permissions for this resource");
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    studentId: user.studentProfile?.id,
  };
}

export async function getServerSession(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        studentProfile: {
          select: { id: true },
        },
      },
    });

    if (!user || !user.isActive) return null;

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      studentId: user.studentProfile?.id,
    };
  } catch {
    return null;
  }
}
