import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { ConflictError, NotFoundError, ok, withErrorHandler } from "@/lib/errors";
import { updateCourseSchema } from "@/lib/validators/course";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = withErrorHandler(async (req: Request, context: RouteContext) => {
  const actor = await requireAuth(req, [Role.ADMIN, Role.STUDENT]);
  const { id } = await context.params;

  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      _count: {
        select: { enrollments: { where: { status: "ENROLLED" } } },
      },
      ...(actor.role === Role.ADMIN
        ? {
            enrollments: {
              orderBy: { enrolledAt: "desc" },
              include: {
                student: {
                  select: {
                    id: true,
                    studentCode: true,
                    firstName: true,
                    lastName: true,
                    department: true,
                    yearLevel: true,
                    user: { select: { email: true } },
                  },
                },
              },
            },
          }
        : {}),
    },
  });

  if (!course) {
    throw new NotFoundError("Course not found");
  }

  return ok({ course });
});

export const PATCH = withErrorHandler(async (req: Request, context: RouteContext) => {
  const actor = await requireAuth(req, [Role.ADMIN]);
  const { id } = await context.params;
  const body = await req.json();
  const data = updateCourseSchema.parse(body);

  const existing = await prisma.course.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Course not found");
  }

  if (data.code && data.code !== existing.code) {
    const duplicate = await prisma.course.findUnique({ where: { code: data.code } });
    if (duplicate) {
      throw new ConflictError("Another course already uses this code");
    }
  }

  const course = await prisma.course.update({
    where: { id },
    data,
    include: {
      _count: {
        select: { enrollments: { where: { status: "ENROLLED" } } },
      },
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "UPDATE_COURSE",
    entityType: "COURSE",
    entityId: course.id,
    details: { code: course.code, fields: Object.keys(data) },
  });

  return ok({ course });
});

export const DELETE = withErrorHandler(async (req: Request, context: RouteContext) => {
  const actor = await requireAuth(req, [Role.ADMIN]);
  const { id } = await context.params;

  const existing = await prisma.course.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Course not found");
  }

  await prisma.course.delete({ where: { id } });

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "DELETE_COURSE",
    entityType: "COURSE",
    entityId: id,
    details: { code: existing.code, title: existing.title },
  });

  return ok({ message: "Course deleted successfully" });
});
