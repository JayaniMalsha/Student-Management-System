import { Role } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { withErrorHandler } from "@/lib/errors";
import { buildCourseWhere, getSearchParamsObject } from "@/lib/queries";
import { courseQuerySchema } from "@/lib/validators/course";

export const GET = withErrorHandler(async (req: Request) => {
  const actor = await requireAuth(req, [Role.ADMIN]);
  const query = courseQuerySchema.parse(getSearchParamsObject(req.url));
  const where = buildCourseWhere(query);

  const courses = await prisma.course.findMany({
    where,
    orderBy: { code: "asc" },
    include: {
      _count: {
        select: { enrollments: { where: { status: "ENROLLED" } } },
      },
    },
  });

  const csv = toCsv(
    ["Code", "Title", "Department", "Instructor", "Semester", "Credits", "Capacity", "Enrolled", "Status"],
    courses.map((c) => [
      c.code,
      c.title,
      c.department,
      c.instructor,
      c.semester,
      c.credits,
      c.capacity,
      c._count.enrollments,
      c.status,
    ])
  );

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "EXPORT_COURSES_CSV",
    entityType: "COURSE",
    details: { count: courses.length },
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="courses-export.csv"',
    },
  });
});
