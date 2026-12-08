import { Prisma, Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { NotFoundError, ok, withErrorHandler } from "@/lib/errors";
import { getSearchParamsObject } from "@/lib/queries";
import { enrollmentStatusEnum } from "@/lib/validators/enrollment";

const studentCoursesQuerySchema = z.object({
  status: enrollmentStatusEnum.optional(),
  search: z.string().trim().optional(),
});

export const GET = withErrorHandler(async (req: Request) => {
  const actor = await requireAuth(req, [Role.STUDENT]);
  if (!actor.studentId) {
    throw new NotFoundError("Student profile not found");
  }

  const query = studentCoursesQuerySchema.parse(getSearchParamsObject(req.url));

  const where: Prisma.EnrollmentWhereInput = {
    studentId: actor.studentId,
  };
  if (query.status) {
    where.status = query.status;
  }
  if (query.search) {
    where.course = {
      OR: [
        { code: { contains: query.search, mode: "insensitive" } },
        { title: { contains: query.search, mode: "insensitive" } },
        { instructor: { contains: query.search, mode: "insensitive" } },
      ],
    };
  }

  const enrollments = await prisma.enrollment.findMany({
    where,
    orderBy: { enrolledAt: "desc" },
    include: {
      course: true,
    },
  });

  return ok({ items: enrollments });
});
