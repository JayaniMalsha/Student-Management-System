import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { ConflictError, ok, withErrorHandler } from "@/lib/errors";
import { buildCourseWhere, getSearchParamsObject } from "@/lib/queries";
import { courseQuerySchema, createCourseSchema } from "@/lib/validators/course";

export const GET = withErrorHandler(async (req: Request) => {
  await requireAuth(req, [Role.ADMIN, Role.STUDENT]);
  const query = courseQuerySchema.parse(getSearchParamsObject(req.url));

  const where = buildCourseWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [courses, total, departmentsRaw, semestersRaw] = await Promise.all([
    prisma.course.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { code: "asc" },
      include: {
        _count: {
          select: {
            enrollments: {
              where: { status: "ENROLLED" },
            },
          },
        },
      },
    }),
    prisma.course.count({ where }),
    prisma.course.findMany({
      distinct: ["department"],
      select: { department: true },
      orderBy: { department: "asc" },
    }),
    prisma.course.findMany({
      distinct: ["semester"],
      select: { semester: true },
      orderBy: { semester: "asc" },
    }),
  ]);

  return ok({
    items: courses,
    departments: departmentsRaw.map((d) => d.department),
    semesters: semestersRaw.map((s) => s.semester),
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
  const data = createCourseSchema.parse(body);

  const existing = await prisma.course.findUnique({ where: { code: data.code } });
  if (existing) {
    throw new ConflictError("A course with this code already exists");
  }

  const course = await prisma.course.create({
    data: {
      code: data.code,
      title: data.title,
      description: data.description ?? null,
      department: data.department,
      credits: data.credits,
      instructor: data.instructor,
      semester: data.semester,
      capacity: data.capacity,
      status: data.status,
    },
    include: {
      _count: {
        select: { enrollments: { where: { status: "ENROLLED" } } },
      },
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "CREATE_COURSE",
    entityType: "COURSE",
    entityId: course.id,
    details: { code: course.code, title: course.title },
  });

  return ok({ course }, 201);
});
