import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { ConflictError, ok, withErrorHandler } from "@/lib/errors";
import { hashPassword } from "@/lib/password";
import { buildStudentWhere, getSearchParamsObject } from "@/lib/queries";
import { createStudentSchema, studentQuerySchema } from "@/lib/validators/student";

export const GET = withErrorHandler(async (req: Request) => {
  await requireAuth(req, [Role.ADMIN]);
  const query = studentQuerySchema.parse(getSearchParamsObject(req.url));

  const where = buildStudentWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [students, total, departmentsRaw] = await Promise.all([
    prisma.student.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { [query.sortBy]: query.sortOrder },
      include: {
        user: {
          select: { id: true, email: true, isActive: true, createdAt: true },
        },
        _count: {
          select: { enrollments: true },
        },
      },
    }),
    prisma.student.count({ where }),
    prisma.student.findMany({
      distinct: ["department"],
      select: { department: true },
      orderBy: { department: "asc" },
    }),
  ]);

  return ok({
    items: students,
    departments: departmentsRaw.map((d) => d.department),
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
  const data = createStudentSchema.parse(body);

  const [existingEmail, existingCode] = await Promise.all([
    prisma.user.findUnique({ where: { email: data.email } }),
    prisma.student.findUnique({ where: { studentCode: data.studentCode } }),
  ]);

  if (existingEmail) {
    throw new ConflictError("A user with this email already exists");
  }
  if (existingCode) {
    throw new ConflictError("A student with this student code already exists");
  }

  const passwordHash = await hashPassword(data.password);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: Role.STUDENT,
        isActive: data.status !== "SUSPENDED",
      },
    });

    return tx.student.create({
      data: {
        userId: user.id,
        studentCode: data.studentCode,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone ?? null,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
        gender: data.gender ?? null,
        address: data.address ?? null,
        department: data.department,
        yearLevel: data.yearLevel,
        status: data.status,
        gpa: data.gpa ?? null,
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
    action: "CREATE_STUDENT",
    entityType: "STUDENT",
    entityId: created.id,
    details: { studentCode: created.studentCode, email: data.email },
  });

  return ok({ student: created }, 201);
});
