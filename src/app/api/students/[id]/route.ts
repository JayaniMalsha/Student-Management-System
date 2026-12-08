import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { ForbiddenError, NotFoundError, ok, withErrorHandler } from "@/lib/errors";
import { updateStudentSchema } from "@/lib/validators/student";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = withErrorHandler(async (req: Request, context: RouteContext) => {
  const actor = await requireAuth(req, [Role.ADMIN, Role.STUDENT]);
  const { id } = await context.params;

  if (actor.role === Role.STUDENT && actor.studentId !== id) {
    throw new ForbiddenError("You can only view your own student record");
  }

  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      user: {
        select: { id: true, email: true, isActive: true, createdAt: true },
      },
      enrollments: {
        orderBy: { enrolledAt: "desc" },
        include: {
          course: true,
        },
      },
    },
  });

  if (!student) {
    throw new NotFoundError("Student not found");
  }

  return ok({ student });
});

export const PATCH = withErrorHandler(async (req: Request, context: RouteContext) => {
  const actor = await requireAuth(req, [Role.ADMIN]);
  const { id } = await context.params;
  const body = await req.json();
  const data = updateStudentSchema.parse(body);

  const existing = await prisma.student.findUnique({
    where: { id },
    include: { user: { select: { id: true, email: true } } },
  });

  if (!existing) {
    throw new NotFoundError("Student not found");
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (data.isActive !== undefined) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { isActive: data.isActive },
      });
    }

    return tx.student.update({
      where: { id },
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
        department: data.department,
        yearLevel: data.yearLevel,
        status: data.status,
        gpa: data.gpa,
      },
      include: {
        user: {
          select: { id: true, email: true, isActive: true, createdAt: true },
        },
        _count: {
          select: { enrollments: true },
        },
      },
    });
  });

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "UPDATE_STUDENT",
    entityType: "STUDENT",
    entityId: id,
    details: { studentCode: updated.studentCode, fields: Object.keys(data) },
  });

  return ok({ student: updated });
});

export const DELETE = withErrorHandler(async (req: Request, context: RouteContext) => {
  const actor = await requireAuth(req, [Role.ADMIN]);
  const { id } = await context.params;

  const existing = await prisma.student.findUnique({
    where: { id },
    include: { user: { select: { id: true, email: true } } },
  });

  if (!existing) {
    throw new NotFoundError("Student not found");
  }

  // Deleting user cascades to student profile, refresh tokens, and enrollments
  await prisma.user.delete({
    where: { id: existing.userId },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "DELETE_STUDENT",
    entityType: "STUDENT",
    entityId: id,
    details: { studentCode: existing.studentCode, email: existing.user.email },
  });

  return ok({ message: "Student deleted successfully" });
});
