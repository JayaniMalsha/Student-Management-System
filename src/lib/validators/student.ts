import { z } from "zod";

export const studentStatusEnum = z.enum(["ACTIVE", "INACTIVE", "GRADUATED", "SUSPENDED"]);

export const createStudentSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long"),
  studentCode: z
    .string()
    .trim()
    .min(3, "Student code must be at least 3 characters")
    .max(30)
    .toUpperCase(),
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  phone: z.string().trim().max(30).optional().nullable(),
  dateOfBirth: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), "Invalid date of birth"),
  gender: z.string().trim().max(30).optional().nullable(),
  address: z.string().trim().max(255).optional().nullable(),
  department: z.string().trim().min(2, "Department is required").max(100),
  yearLevel: z.coerce.number().int().min(1).max(6).default(1),
  status: studentStatusEnum.default("ACTIVE"),
  gpa: z.coerce.number().min(0).max(4).optional().nullable(),
});

export const updateStudentSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  dateOfBirth: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), "Invalid date of birth"),
  gender: z.string().trim().max(30).optional().nullable(),
  address: z.string().trim().max(255).optional().nullable(),
  department: z.string().trim().min(2).max(100).optional(),
  yearLevel: z.coerce.number().int().min(1).max(6).optional(),
  status: studentStatusEnum.optional(),
  gpa: z.coerce.number().min(0).max(4).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const updateOwnProfileSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required").max(80).optional(),
    lastName: z.string().trim().min(1, "Last name is required").max(80).optional(),
    phone: z.string().trim().max(30).optional().nullable(),
    dateOfBirth: z
      .string()
      .trim()
      .optional()
      .nullable()
      .refine((v) => !v || !Number.isNaN(Date.parse(v)), "Invalid date of birth"),
    gender: z.string().trim().max(30).optional().nullable(),
    address: z.string().trim().max(255).optional().nullable(),
    currentPassword: z.string().min(6).optional(),
    newPassword: z.string().min(8, "New password must be at least 8 characters").max(100).optional(),
  })
  .refine(
    (data) => {
      if (data.newPassword && !data.currentPassword) return false;
      return true;
    },
    {
      message: "Current password is required to set a new password",
      path: ["currentPassword"],
    }
  );

export const studentQuerySchema = z.object({
  search: z.string().trim().optional(),
  department: z.string().trim().optional(),
  status: studentStatusEnum.optional(),
  yearLevel: z.coerce.number().int().min(1).max(6).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z.enum(["createdAt", "firstName", "lastName", "studentCode", "gpa", "yearLevel"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
