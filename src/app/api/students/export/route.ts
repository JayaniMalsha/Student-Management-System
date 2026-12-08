import { Role } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { withErrorHandler } from "@/lib/errors";
import { buildStudentWhere, getSearchParamsObject } from "@/lib/queries";
import { studentQuerySchema } from "@/lib/validators/student";

export const GET = withErrorHandler(async (req: Request) => {
  const actor = await requireAuth(req, [Role.ADMIN]);
  const query = studentQuerySchema.parse(getSearchParamsObject(req.url));
  const where = buildStudentWhere(query);

  const students = await prisma.student.findMany({
    where,
    orderBy: { studentCode: "asc" },
    include: {
      user: { select: { email: true, isActive: true } },
      _count: { select: { enrollments: true } },
    },
  });

  const csv = toCsv(
    [
      "Student Code",
      "First Name",
      "Last Name",
      "Email",
      "Department",
      "Year Level",
      "Status",
      "GPA",
      "Phone",
      "Enrollments",
    ],
    students.map((s) => [
      s.studentCode,
      s.firstName,
      s.lastName,
      s.user.email,
      s.department,
      s.yearLevel,
      s.status,
      s.gpa ?? "",
      s.phone ?? "",
      s._count.enrollments,
    ])
  );

  await recordAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "EXPORT_STUDENTS_CSV",
    entityType: "STUDENT",
    details: { count: students.length },
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="students-export.csv"',
    },
  });
});
