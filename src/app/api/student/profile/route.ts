import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import {
  BadRequestError,
  NotFoundError,
  ok,
  withErrorHandler,
} from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/password";
import { updateOwnProfileSchema } from "@/lib/validators/student";

export const GET = withErrorHandler(async (req: Request) => {
  const actor = await requireAuth(req, [Role.STUDENT]);

  const student = await prisma.student.findUnique({
    where: { userId: actor.id },
    include: {
      user: {
        select: { id: true, email: true, role: true, createdAt: true },
      },
      enrollments: {
        include: {
          course: {
            select: { credits: true },
          },
        },
      },
    },
  });

  if (!student) {
    throw new NotFoundError("Student profile not found");
  }

  const enrolledCount = student.enrollments.filter((e) => e.status === "ENROLLED").length;
  const completedCount = student.enrollments.filter((e) => e.status === "COMPLETED").length;
  const totalCredits = student.enrollments
    .filter((e) => e.status !== "DROPPED")
    .reduce((sum, e) => sum + e.course.credits, 0);

  return ok({
    profile: {
      id: student.id,
      userId: student.userId,
      studentCode: student.studentCode,
      firstName: student.firstName,
      lastName: student.lastName,
      phone: student.phone,
      dateOfBirth: student.dateOfBirth,
      gender: student.gender,
      address: student.address,
      department: student.department,
      yearLevel: student.yearLevel,
      status: student.status,
      gpa: student.gpa,
      createdAt: student.createdAt,
      updatedAt: student.updatedAt,
      user: student.user,
    },
    stats: {
      enrolledCount,
      completedCount,
      totalCredits,
    },
  });
});

export const PATCH = withErrorHandler(async (req: Request) => {
  const actor = await requireAuth(req, [Role.STUDENT]);
  const body = await req.json();
  const data = updateOwnProfileSchema.parse(body);

  const existing = await prisma.student.findUnique({
    where: { userId: actor.id },
    include: { user: true },
  });

  if (!existing) {
    throw new NotFoundError("Student profile not found");
  }

  if (data.newPassword) {
    const validCurrent = await verifyPassword(
      data.currentPassword ?? "",
      existing.user.passwordHash
    );
    if (!validCurrent) {
      throw new BadRequestError("Current password is incorrect");
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (data.newPassword) {
      const newHash = await hashPassword(data.newPassword);
      await tx.user.update({
        where: { id: actor.id },
        data: { passwordHash: newHash },
      });
    }

    return tx.student.update({
      where: { id: existing.id },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        dateOfBirth:
          data.dateOfBirth === undefined
            ? undefined
            : data.dateOfBirth
              ? new Date(data.dateOfBirth)
              : null,
        gender: data.gender,
        address: data.address,
      },
      include: {
        user: {
          select: { id: true, email: true, role: true, createdAt: true },
        },
      },
    });
  });

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "UPDATE_PROFILE",
    entityType: "STUDENT",
    entityId: updated.id,
    details: {
      updatedFields: Object.keys(data).filter(
        (k) => k !== "currentPassword" && k !== "newPassword"
      ),
      passwordChanged: Boolean(data.newPassword),
    },
  });

  return ok({ profile: updated });
});
