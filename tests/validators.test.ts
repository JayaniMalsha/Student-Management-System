import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import { loginSchema } from "@/lib/validators/auth";
import { createCourseSchema } from "@/lib/validators/course";
import { createEnrollmentSchema } from "@/lib/validators/enrollment";
import { createStudentSchema, updateOwnProfileSchema } from "@/lib/validators/student";

describe("Zod input validators", () => {
  it("normalizes email and validates login input", () => {
    const parsed = loginSchema.parse({
      email: "  Admin@YMBa-Edu.com ",
      password: "Password123",
    });
    expect(parsed.email).toBe("admin@ymba-edu.com");
  });

  it("validates createStudentSchema and enforces GPA bounds", () => {
    const valid = createStudentSchema.parse({
      email: "stu@ymba-edu.com",
      password: "Password@123",
      studentCode: "stu-2026-099",
      firstName: "Aarav",
      lastName: "Perera",
      department: "Computer Science",
      yearLevel: "2",
      gpa: "3.85",
    });
    expect(valid.studentCode).toBe("STU-2026-099");
    expect(valid.yearLevel).toBe(2);
    expect(valid.gpa).toBe(3.85);

    expect(() =>
      createStudentSchema.parse({
        email: "stu@ymba-edu.com",
        password: "Password@123",
        studentCode: "STU-1",
        firstName: "A",
        lastName: "B",
        department: "CS",
        gpa: 4.9,
      })
    ).toThrow();
  });

  it("requires currentPassword when newPassword is provided on student self-update", () => {
    expect(() =>
      updateOwnProfileSchema.parse({
        firstName: "Maya",
        newPassword: "NewPassword@123",
      })
    ).toThrow();

    const valid = updateOwnProfileSchema.parse({
      firstName: "Maya",
      currentPassword: "OldPassword@123",
      newPassword: "NewPassword@123",
    });
    expect(valid.firstName).toBe("Maya");
  });

  it("uppercases course code in createCourseSchema", () => {
    const course = createCourseSchema.parse({
      code: "cs-405",
      title: "Distributed Systems",
      department: "Computer Science",
      instructor: "Dr. Vance",
      semester: "Fall 2026",
    });
    expect(course.code).toBe("CS-405");
    expect(course.capacity).toBe(40);
  });

  it("validates UUIDs in createEnrollmentSchema", () => {
    expect(() =>
      createEnrollmentSchema.parse({
        studentId: "not-a-uuid",
        courseId: "11111111-1111-4111-8111-111111111111",
      })
    ).toThrow();
  });
});

describe("CSV serializer", () => {
  it("escapes quotes, commas, and neutralizes formula injection", () => {
    const csv = toCsv(
      ["Name", "Formula", "Note"],
      [["Perera, Aarav", "=CMD()", 'Said "Hello"']]
    );
    expect(csv).toBe('Name,Formula,Note\r\n"Perera, Aarav",\'=CMD(),"Said ""Hello"""');
  });
});
