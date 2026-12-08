import { z } from "zod";

export const enrollmentStatusEnum = z.enum(["ENROLLED", "COMPLETED", "DROPPED"]);

export const createEnrollmentSchema = z.object({
  studentId: z.string().uuid("Valid student ID is required"),
  courseId: z.string().uuid("Valid course ID is required"),
  status: enrollmentStatusEnum.default("ENROLLED"),
  grade: z.string().trim().max(5).optional().nullable(),
});

export const updateEnrollmentSchema = z.object({
  status: enrollmentStatusEnum.optional(),
  grade: z.string().trim().max(5).optional().nullable(),
});

export const enrollmentQuerySchema = z.object({
  studentId: z.string().uuid().optional(),
  courseId: z.string().uuid().optional(),
  status: enrollmentStatusEnum.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});
