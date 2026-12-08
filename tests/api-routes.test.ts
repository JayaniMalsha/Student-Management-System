import { beforeEach, describe, expect, it, vi } from "vitest";
import { signAccessToken, signRefreshToken } from "@/lib/jwt";
import { hashPassword, hashToken } from "@/lib/password";
import { resetRateLimitStore } from "@/lib/rate-limit";

const mockPrisma = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  student: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  course: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
  },
  enrollment: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
  },
  refreshToken: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as refreshPost } from "@/app/api/auth/refresh/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { GET as studentsGet, POST as studentsPost } from "@/app/api/students/route";
import { POST as enrollmentsPost } from "@/app/api/enrollments/route";
import { PATCH as studentProfilePatch } from "@/app/api/student/profile/route";

describe("REST API route handlers & server-side RBAC", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
    mockPrisma.auditLog.create.mockResolvedValue({ id: "audit-1" });
  });

  it("logs in a valid user, stores hashed refresh token, and sets HttpOnly cookies", async () => {
    const passwordHash = await hashPassword("Admin@123456");
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "admin-1",
      email: "admin@ymba-edu.com",
      passwordHash,
      role: "ADMIN",
      isActive: true,
      studentProfile: null,
    });
    mockPrisma.refreshToken.create.mockResolvedValue({ id: "rt-1" });

    const req = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@ymba-edu.com", password: "Admin@123456" }),
    });

    const res = await loginPost(req, {});
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.user.role).toBe("ADMIN");
    expect(json.data.accessToken).toBeTruthy();
    expect(json.data.refreshToken).toBeTruthy();
    expect(mockPrisma.refreshToken.create).toHaveBeenCalledTimes(1);
    expect(res.headers.get("set-cookie")).toContain("sms_access_token=");
  });

  it("rotates refresh tokens on POST /api/auth/refresh", async () => {
    const rawRefresh = await signRefreshToken({ sub: "admin-1", jti: "old-jti" });
    mockPrisma.refreshToken.findUnique.mockResolvedValue({
      id: "old-jti",
      tokenHash: hashToken(rawRefresh),
      userId: "admin-1",
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        id: "admin-1",
        email: "admin@ymba-edu.com",
        role: "ADMIN",
        isActive: true,
        studentProfile: null,
      },
    });
    mockPrisma.$transaction.mockResolvedValue([{}, {}]);

    const req = new Request("http://localhost:3000/api/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: rawRefresh }),
    });

    const res = await refreshPost(req, {});
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.accessToken).toBeTruthy();
    expect(json.data.refreshToken).not.toBe(rawRefresh);
    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it("revokes refresh token on POST /api/auth/logout", async () => {
    mockPrisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });
    const req = new Request("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: "some-refresh-token" }),
    });

    const res = await logoutPost(req, {});
    expect(res.status).toBe(200);
    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledTimes(1);
  });

  it("returns 401 when unauthenticated user requests GET /api/students", async () => {
    const req = new Request("http://localhost:3000/api/students");
    const res = await studentsGet(req, {});
    expect(res.status).toBe(401);
  });

  it("enforces server-side RBAC: blocks STUDENT from Admin GET /api/students with 403", async () => {
    const studentToken = await signAccessToken({
      sub: "stu-user-1",
      email: "student@ymba-edu.com",
      role: "STUDENT",
    });

    mockPrisma.user.findUnique.mockResolvedValue({
      id: "stu-user-1",
      email: "student@ymba-edu.com",
      role: "STUDENT",
      isActive: true,
      studentProfile: { id: "stu-profile-1" },
    });

    const req = new Request("http://localhost:3000/api/students", {
      headers: { Authorization: `Bearer ${studentToken}` },
    });

    const res = await studentsGet(req, {});
    expect(res.status).toBe(403);
  });

  it("allows ADMIN to create a student via POST /api/students", async () => {
    const adminToken = await signAccessToken({
      sub: "admin-1",
      email: "admin@ymba-edu.com",
      role: "ADMIN",
    });

    mockPrisma.user.findUnique
      .mockResolvedValueOnce({
        id: "admin-1",
        email: "admin@ymba-edu.com",
        role: "ADMIN",
        isActive: true,
        studentProfile: null,
      })
      .mockResolvedValueOnce(null); // email availability check

    mockPrisma.student.findUnique.mockResolvedValueOnce(null); // code check

    const createdStudent = {
      id: "stu-id-99",
      studentCode: "STU-2026-099",
      firstName: "Kasun",
      lastName: "Silva",
      department: "Computer Science",
      yearLevel: 1,
      status: "ACTIVE",
      user: { id: "user-99", email: "kasun@ymba-edu.com", isActive: true },
      _count: { enrollments: 0 },
    };

    mockPrisma.$transaction.mockImplementation(async (cb) => {
      return cb({
        user: { create: vi.fn().mockResolvedValue({ id: "user-99" }) },
        student: { create: vi.fn().mockResolvedValue(createdStudent) },
      });
    });

    const req = new Request("http://localhost:3000/api/students", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        email: "kasun@ymba-edu.com",
        password: "Password@123",
        studentCode: "STU-2026-099",
        firstName: "Kasun",
        lastName: "Silva",
        department: "Computer Science",
      }),
    });

    const res = await studentsPost(req, {});
    const json = await res.json();
    expect(res.status).toBe(201);
    expect(json.data.student.studentCode).toBe("STU-2026-099");
  });

  it("blocks enrollment when course has reached capacity", async () => {
    const adminToken = await signAccessToken({
      sub: "admin-1",
      email: "admin@ymba-edu.com",
      role: "ADMIN",
    });

    mockPrisma.user.findUnique.mockResolvedValue({
      id: "admin-1",
      email: "admin@ymba-edu.com",
      role: "ADMIN",
      isActive: true,
      studentProfile: null,
    });

    const studentUuid = "11111111-1111-4111-8111-111111111111";
    const courseUuid = "22222222-2222-4222-8222-222222222222";

    mockPrisma.student.findUnique.mockResolvedValue({ id: studentUuid });
    mockPrisma.course.findUnique.mockResolvedValue({
      id: courseUuid,
      status: "OPEN",
      capacity: 25,
      _count: { enrollments: 25 },
    });
    mockPrisma.enrollment.findUnique.mockResolvedValue(null);

    const req = new Request("http://localhost:3000/api/enrollments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ studentId: studentUuid, courseId: courseUuid }),
    });

    const res = await enrollmentsPost(req, {});
    const json = await res.json();
    expect(res.status).toBe(400);
    expect(json.error.message).toContain("capacity");
  });

  it("allows STUDENT to update their own personal profile via PATCH /api/student/profile", async () => {
    const studentToken = await signAccessToken({
      sub: "stu-user-1",
      email: "student@ymba-edu.com",
      role: "STUDENT",
    });

    mockPrisma.user.findUnique.mockResolvedValue({
      id: "stu-user-1",
      email: "student@ymba-edu.com",
      role: "STUDENT",
      isActive: true,
      studentProfile: { id: "stu-profile-1" },
    });

    mockPrisma.student.findUnique.mockResolvedValue({
      id: "stu-profile-1",
      userId: "stu-user-1",
      user: { id: "stu-user-1", passwordHash: "hash" },
    });

    mockPrisma.$transaction.mockImplementation(async (cb) => {
      return cb({
        user: { update: vi.fn() },
        student: {
          update: vi.fn().mockResolvedValue({
            id: "stu-profile-1",
            firstName: "Aarav",
            lastName: "Perera-Updated",
            phone: "+94 77 999 8888",
          }),
        },
      });
    });

    const req = new Request("http://localhost:3000/api/student/profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        lastName: "Perera-Updated",
        phone: "+94 77 999 8888",
      }),
    });

    const res = await studentProfilePatch(req, {});
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.data.profile.lastName).toBe("Perera-Updated");
  });
});
