import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { NotFoundError, ok, withErrorHandler } from "@/lib/errors";
import { updateEnrollmentSchema } from "@/lib/validators/enrollment";

type RouteContext = { params: Promise<{ id: string }> };

export const PATCH = withErrorHandler(async (req: Request, context: RouteContext) => {
  const actor = await requireAuth(req, [Role.ADMIN]);
  const { id } = await context.params;
  const body = await req.json();
  const data = updateEnrollmentSchema.parse(body);

  const existing = await prisma.enrollment.findUnique({
    where: { id },
    include: {
      student: { select: { studentCode: true } },
      course: { select: { code: true } },
    },
  });

  if (!existing) {
    throw new NotFoundError("Enrollment not found");
  }

  const enrollment = await prisma.enrollment.update({
    where: { id },
    data: {
      status: data.status,
      grade: data.grade,
    },
    include: {
      student: {
        select: { id: true, studentCode: true, firstName: true, lastName: true },
      },
      course: {
        select: { id: true, code: true, title: true },
      },
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "UPDATE_ENROLLMENT",
    entityType: "ENROLLMENT",
    entityId: id,
    details: {
      studentCode: existing.student.studentCode,
      courseCode: existing.course.code,
      status: enrollment.status,
      grade: enrollment.grade,
    },
  });

  return ok({ enrollment });
});

export const DELETE = withErrorHandler(async (req: Request, context: RouteContext) => {
  const actor = await requireAuth(req, [Role.ADMIN]);
  const { id } = await context.params;

  const existing = await prisma.enrollment.findUnique({
    where: { id },
    include: {
      student: { select: { studentCode: true } },
      course: { select: { code: true } },
    },
  });

  if (!existing) {
    throw new NotFoundError("Enrollment not found");
  }

  await prisma.enrollment.delete({ where: { id } });

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "UNENROLL_STUDENT",
    entityType: "ENROLLMENT",
    entityId: id,
    details: {
      studentCode: existing.student.studentCode,
      courseCode: existing.course.code,
    },
  });

  return ok({ message: "Student unenrolled successfully" });
});
