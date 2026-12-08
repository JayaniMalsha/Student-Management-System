import { CourseStatus, Prisma, StudentStatus } from "@prisma/client";

export function buildStudentWhere(params: {
  search?: string;
  department?: string;
  status?: StudentStatus;
  yearLevel?: number;
}): Prisma.StudentWhereInput {
  const where: Prisma.StudentWhereInput = {};

  if (params.search) {
    where.OR = [
      { firstName: { contains: params.search, mode: "insensitive" } },
      { lastName: { contains: params.search, mode: "insensitive" } },
      { studentCode: { contains: params.search, mode: "insensitive" } },
      { user: { email: { contains: params.search, mode: "insensitive" } } },
    ];
  }

  if (params.department) {
    where.department = params.department;
  }
  if (params.status) {
    where.status = params.status;
  }
  if (params.yearLevel) {
    where.yearLevel = params.yearLevel;
  }

  return where;
}

export function buildCourseWhere(params: {
  search?: string;
  department?: string;
  status?: CourseStatus;
  semester?: string;
}): Prisma.CourseWhereInput {
  const where: Prisma.CourseWhereInput = {};

  if (params.search) {
    where.OR = [
      { code: { contains: params.search, mode: "insensitive" } },
      { title: { contains: params.search, mode: "insensitive" } },
      { instructor: { contains: params.search, mode: "insensitive" } },
    ];
  }

  if (params.department) {
    where.department = params.department;
  }
  if (params.status) {
    where.status = params.status;
  }
  if (params.semester) {
    where.semester = params.semester;
  }

  return where;
}

export function getSearchParamsObject(urlString: string): Record<string, string | undefined> {
  const { searchParams } = new URL(urlString);
  const obj: Record<string, string | undefined> = {};
  for (const [key, value] of searchParams.entries()) {
    if (value !== "") {
      obj[key] = value;
    }
  }
  return obj;
}
