import { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  ok,
  withErrorHandler,
} from "@/lib/errors";
import { getSearchParamsObject } from "@/lib/queries";
import {
  createEnrollmentSchema,
  enrollmentQuerySchema,
} from "@/lib/validators/enrollment";

export const GET = withErrorHandler(async (req: Request) => {
  await requireAuth(req, [Role.ADMIN]);
  const query = enrollmentQuerySchema.parse(getSearchParamsObject(req.url));

  const where: Prisma.EnrollmentWhereInput = {};
  if (query.studentId) where.studentId = query.studentId;
  if (query.courseId) where.courseId = query.courseId;
  if (query.status) where.status = query.status;

  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { enrolledAt: "desc" },
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            firstName: true,
            lastName: true,
            department: true,
            user: { select: { email: true } },
          },
        },
        course: {
          select: {
            id: true,
            code: true,
            title: true,
            department: true,
            semester: true,
            credits: true,
            instructor: true,
          },
        },
      },
    }),
    prisma.enrollment.count({ where }),
  ]);

  return ok({
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  });
});

export const POST = withErrorHandler(async (req: Request) => {
  const actor = await requireAuth(req, [Role.ADMIN]);
  const body = await req.json();
  const data = createEnrollmentSchema.parse(body);

  const [student, course, existing] = await Promise.all([
    prisma.student.findUnique({ where: { id: data.studentId } }),
    prisma.course.findUnique({
      where: { id: data.courseId },
      include: {
        _count: {
          select: { enrollments: { where: { status: "ENROLLED" } } },
        },
      },
    }),
    prisma.enrollment.findUnique({
      where: {
        studentId_courseId: {
          studentId: data.studentId,
          courseId: data.courseId,
        },
      },
    }),
  ]);

  if (!student) {
    throw new NotFoundError("Student not found");
  }
  if (!course) {
    throw new NotFoundError("Course not found");
  }
  if (existing) {
    throw new ConflictError("Student is already enrolled in this course");
  }
  if (course.status !== "OPEN" && data.status === "ENROLLED") {
    throw new BadRequestError(`Cannot enroll student because course status is ${course.status}`);
  }
  if (data.status === "ENROLLED" && course._count.enrollments >= course.capacity) {
    throw new BadRequestError("Course has reached maximum enrollment capacity");
  }

  const enrollment = await prisma.enrollment.create({
    data: {
      studentId: data.studentId,
      courseId: data.courseId,
      status: data.status,
      grade: data.grade ?? null,
    },
    include: {
      student: {
        select: {
          id: true,
          studentCode: true,
          firstName: true,
          lastName: true,
        },
      },
      course: {
        select: {
          id: true,
          code: true,
          title: true,
        },
      },
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "ENROLL_STUDENT",
    entityType: "ENROLLMENT",
    entityId: enrollment.id,
    details: {
      studentCode: enrollment.student.studentCode,
      courseCode: enrollment.course.code,
    },
  });

  return ok({ enrollment }, 201);
});
