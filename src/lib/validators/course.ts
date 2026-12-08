import { z } from "zod";

export const courseStatusEnum = z.enum(["OPEN", "CLOSED", "ARCHIVED"]);

export const createCourseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Course code must be at least 2 characters")
    .max(20)
    .toUpperCase(),
  title: z.string().trim().min(3, "Course title is required").max(150),
  description: z.string().trim().max(1000).optional().nullable(),
  department: z.string().trim().min(2, "Department is required").max(100),
  credits: z.coerce.number().int().min(1).max(12).default(3),
  instructor: z.string().trim().min(2, "Instructor name is required").max(100),
  semester: z.string().trim().min(2, "Semester is required").max(50),
  capacity: z.coerce.number().int().min(1).max(500).default(40),
  status: courseStatusEnum.default("OPEN"),
});

export const updateCourseSchema = createCourseSchema.partial();

export const courseQuerySchema = z.object({
  search: z.string().trim().optional(),
  department: z.string().trim().optional(),
  status: courseStatusEnum.optional(),
  semester: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
