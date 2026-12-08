import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ok, withErrorHandler } from "@/lib/errors";

export const GET = withErrorHandler(async (req: Request) => {
  await requireAuth(req, [Role.ADMIN]);

  const [
    totalStudents,
    activeStudents,
    totalCourses,
    openCourses,
    totalEnrollments,
    activeEnrollments,
    gpaAgg,
    departmentGroups,
    enrollmentStatusGroups,
    recentEnrollments,
    recentAuditLogs,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.student.count({ where: { status: "ACTIVE" } }),
    prisma.course.count(),
    prisma.course.count({ where: { status: "OPEN" } }),
    prisma.enrollment.count(),
    prisma.enrollment.count({ where: { status: "ENROLLED" } }),
    prisma.student.aggregate({ _avg: { gpa: true } }),
    prisma.student.groupBy({
      by: ["department"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
    }),
    prisma.enrollment.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
    prisma.enrollment.findMany({
      take: 6,
      orderBy: { enrolledAt: "desc" },
      include: {
        student: {
          select: { id: true, studentCode: true, firstName: true, lastName: true },
        },
        course: {
          select: { id: true, code: true, title: true },
        },
      },
    }),
    prisma.auditLog.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return ok({
    summary: {
      totalStudents,
      activeStudents,
      totalCourses,
      openCourses,
      totalEnrollments,
      activeEnrollments,
      averageGpa: gpaAgg._avg.gpa ? Number(gpaAgg._avg.gpa.toFixed(2)) : 0,
    },
    departmentDistribution: departmentGroups.map((d) => ({
      department: d.department,
      count: d._count.id,
    })),
    enrollmentBreakdown: enrollmentStatusGroups.map((e) => ({
      status: e.status,
      count: e._count.id,
    })),
    recentEnrollments,
    recentAuditLogs,
  });
});
