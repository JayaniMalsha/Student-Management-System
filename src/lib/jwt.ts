import { SignJWT, jwtVerify, type JWTPayload } from "jose";

export type UserRole = "ADMIN" | "STUDENT";

export interface AccessTokenPayload extends JWTPayload {
  sub: string;
  email: string;
  role: UserRole;
  type: "access";
}

export interface RefreshTokenPayload extends JWTPayload {
  sub: string;
  jti: string;
  type: "refresh";
}

function getSecretBytes(envName: "JWT_ACCESS_SECRET" | "JWT_REFRESH_SECRET"): Uint8Array {
  const secret = process.env[envName];
  if (secret && secret.length >= 16) {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(`${envName} must be configured with at least 16 characters in production`);
  }
  const fallback =
    envName === "JWT_ACCESS_SECRET"
      ? "dev-access-secret-change-in-production-32-chars-min"
      : "dev-refresh-secret-change-in-production-32-chars-min";
  return new TextEncoder().encode(fallback);
}

export function getAccessExpiresIn(): string {
  return process.env.JWT_ACCESS_EXPIRES_IN || "15m";
}

export function getRefreshExpiresIn(): string {
  return process.env.JWT_REFRESH_EXPIRES_IN || "7d";
}

export function parseDurationToMs(duration: string): number {
  const match = /^(\d+)([smhd])$/.exec(duration.trim());
  if (!match) {
    return 15 * 60 * 1000;
  }
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
}

export async function signAccessToken(payload: {
  sub: string;
  email: string;
  role: UserRole;
}): Promise<string> {
  return new SignJWT({
    email: payload.email,
    role: payload.role,
    type: "access",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(getAccessExpiresIn())
    .sign(getSecretBytes("JWT_ACCESS_SECRET"));
}

export async function signRefreshToken(payload: {
  sub: string;
  jti: string;
}): Promise<string> {
  return new SignJWT({
    type: "refresh",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setJti(payload.jti)
    .setIssuedAt()
    .setExpirationTime(getRefreshExpiresIn())
    .sign(getSecretBytes("JWT_REFRESH_SECRET"));
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  const { payload } = await jwtVerify(token, getSecretBytes("JWT_ACCESS_SECRET"), {
    algorithms: ["HS256"],
  });
  if (payload.type !== "access" || !payload.sub || !payload.role || !payload.email) {
    throw new Error("Invalid access token payload");
  }
  return payload as AccessTokenPayload;
}

export async function verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
  const { payload } = await jwtVerify(token, getSecretBytes("JWT_REFRESH_SECRET"), {
    algorithms: ["HS256"],
  });
  if (payload.type !== "refresh" || !payload.sub || !payload.jti) {
    throw new Error("Invalid refresh token payload");
  }
  return payload as RefreshTokenPayload;
}
