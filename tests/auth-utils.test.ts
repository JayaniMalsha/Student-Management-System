import { beforeEach, describe, expect, it } from "vitest";
import {
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "@/lib/jwt";
import { hashPassword, hashToken, verifyPassword } from "@/lib/password";
import { checkRateLimit, resetRateLimitStore } from "@/lib/rate-limit";

describe("JWT utilities", () => {
  it("signs and verifies an access token", async () => {
    const token = await signAccessToken({
      sub: "user-123",
      email: "admin@ymba-edu.com",
      role: "ADMIN",
    });

    const payload = await verifyAccessToken(token);
    expect(payload.sub).toBe("user-123");
    expect(payload.email).toBe("admin@ymba-edu.com");
    expect(payload.role).toBe("ADMIN");
    expect(payload.type).toBe("access");
  });

  it("signs and verifies a refresh token", async () => {
    const token = await signRefreshToken({
      sub: "user-123",
      jti: "jti-456",
    });

    const payload = await verifyRefreshToken(token);
    expect(payload.sub).toBe("user-123");
    expect(payload.jti).toBe("jti-456");
    expect(payload.type).toBe("refresh");
  });

  it("rejects verifying a refresh token as an access token", async () => {
    const refreshToken = await signRefreshToken({ sub: "user-1", jti: "jti-1" });
    await expect(verifyAccessToken(refreshToken)).rejects.toThrow();
  });

  it("parses duration strings accurately", () => {
    expect(parseDurationToMs("15m")).toBe(15 * 60 * 1000);
    expect(parseDurationToMs("7d")).toBe(7 * 24 * 60 * 60 * 1000);
    expect(parseDurationToMs("2h")).toBe(2 * 60 * 60 * 1000);
  });
});

describe("Password & token hashing", () => {
  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("Secret@123");
    expect(hash).not.toBe("Secret@123");
    expect(await verifyPassword("Secret@123", hash)).toBe(true);
    expect(await verifyPassword("Wrong@123", hash)).toBe(false);
  });

  it("deterministically hashes refresh tokens with SHA-256", () => {
    const h1 = hashToken("sample-token");
    const h2 = hashToken("sample-token");
    const h3 = hashToken("other-token");
    expect(h1).toHaveLength(64);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });
});

describe("Rate limiter", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests within limit and blocks once exceeded", () => {
    for (let i = 0; i < 3; i++) {
      const res = checkRateLimit("login:1.2.3.4", 3, 60_000);
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(2 - i);
    }

    const blocked = checkRateLimit("login:1.2.3.4", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
