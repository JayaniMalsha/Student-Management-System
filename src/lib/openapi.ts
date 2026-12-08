export function getOpenApiSpec(serverUrl = "http://localhost:3000") {
  return {
    openapi: "3.0.3",
    info: {
      title: "YMBA FutureGen — Student Management System API",
      version: "1.0.0",
      description:
        "REST API for Student Management System with JWT access/refresh authentication, server-side RBAC (ADMIN, STUDENT), student & course CRUD, enrollments, audit logging, and CSV export.",
    },
    servers: [
      {
        url: serverUrl,
        description: "Current server",
      },
    ],
    tags: [
      { name: "System", description: "Health check and OpenAPI specification" },
      { name: "Auth", description: "JWT authentication, token rotation, and session endpoints" },
      { name: "Admin", description: "Dashboard analytics and audit logs (ADMIN only)" },
      { name: "Students", description: "Student management and CSV export" },
      { name: "Courses", description: "Course catalog management and CSV export" },
      { name: "Enrollments", description: "Course enrollment and grading (ADMIN only)" },
      { name: "Student Portal", description: "Student self-service profile and courses (STUDENT only)" },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
        CookieAuth: {
          type: "apiKey",
          in: "cookie",
          name: "sms_access_token",
        },
      },
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            error: {
              type: "object",
              properties: {
                code: { type: "string", example: "VALIDATION_ERROR" },
                message: { type: "string", example: "Input validation failed" },
                details: { type: "array", items: { type: "object" } },
              },
            },
          },
        },
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email", example: "admin@ymba-edu.com" },
            password: { type: "string", minLength: 6, example: "Admin@123456" },
          },
        },
        CreateStudentRequest: {
          type: "object",
          required: ["email", "password", "studentCode", "firstName", "lastName", "department"],
          properties: {
            email: { type: "string", format: "email" },
            password: { type: "string", minLength: 8 },
            studentCode: { type: "string", example: "STU-2026-015" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            phone: { type: "string", nullable: true },
            dateOfBirth: { type: "string", format: "date", nullable: true },
            gender: { type: "string", nullable: true },
            address: { type: "string", nullable: true },
            department: { type: "string", example: "Computer Science" },
            yearLevel: { type: "integer", minimum: 1, maximum: 6, default: 1 },
            status: { type: "string", enum: ["ACTIVE", "INACTIVE", "GRADUATED", "SUSPENDED"] },
            gpa: { type: "number", minimum: 0, maximum: 4, nullable: true },
          },
        },
        CreateCourseRequest: {
          type: "object",
          required: ["code", "title", "department", "instructor", "semester"],
          properties: {
            code: { type: "string", example: "CS-310" },
            title: { type: "string", example: "Cloud Native Architecture" },
            description: { type: "string", nullable: true },
            department: { type: "string", example: "Computer Science" },
            credits: { type: "integer", minimum: 1, maximum: 12, default: 3 },
            instructor: { type: "string", example: "Dr. Elena Vance" },
            semester: { type: "string", example: "Fall 2026" },
            capacity: { type: "integer", minimum: 1, maximum: 500, default: 40 },
            status: { type: "string", enum: ["OPEN", "CLOSED", "ARCHIVED"], default: "OPEN" },
          },
        },
        CreateEnrollmentRequest: {
          type: "object",
          required: ["studentId", "courseId"],
          properties: {
            studentId: { type: "string", format: "uuid" },
            courseId: { type: "string", format: "uuid" },
            status: { type: "string", enum: ["ENROLLED", "COMPLETED", "DROPPED"], default: "ENROLLED" },
            grade: { type: "string", nullable: true },
          },
        },
      },
    },
    paths: {
      "/api/health": {
        get: {
          tags: ["System"],
          summary: "Health check",
          responses: {
            "200": { description: "Database connected and service healthy" },
            "503": { description: "Database unavailable" },
          },
        },
      },
      "/api/docs": {
        get: {
          tags: ["System"],
          summary: "OpenAPI 3.0.3 JSON specification",
          responses: { "200": { description: "OpenAPI JSON document" } },
        },
      },
      "/api/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Sign in with email and password (rate-limited)",
          requestBody: {
            required: true,
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } },
            },
          },
          responses: {
            "200": { description: "Authenticated with access & refresh tokens and HttpOnly cookies" },
            "401": { description: "Invalid credentials" },
            "429": { description: "Rate limit exceeded" },
          },
        },
      },
      "/api/auth/refresh": {
        post: {
          tags: ["Auth"],
          summary: "Rotate refresh token and issue new access token",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { refreshToken: { type: "string" } },
                },
              },
            },
          },
          responses: {
            "200": { description: "Tokens rotated successfully" },
            "401": { description: "Invalid, expired, or revoked refresh token" },
          },
        },
      },
      "/api/auth/logout": {
        post: {
          tags: ["Auth"],
          summary: "Revoke refresh token and clear session cookies",
          responses: { "200": { description: "Logged out successfully" } },
        },
      },
      "/api/auth/me": {
        get: {
          tags: ["Auth"],
          summary: "Get current authenticated user",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          responses: {
            "200": { description: "Authenticated user details" },
            "401": { description: "Unauthorized" },
          },
        },
      },
      "/api/admin/stats": {
        get: {
          tags: ["Admin"],
          summary: "Get dashboard KPI statistics, distributions, and recent logs (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          responses: {
            "200": { description: "Admin analytics payload" },
            "403": { description: "Forbidden (non-admin)" },
          },
        },
      },
      "/api/audit-logs": {
        get: {
          tags: ["Admin"],
          summary: "List paginated audit logs (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [
            { name: "search", in: "query", schema: { type: "string" } },
            { name: "entityType", in: "query", schema: { type: "string" } },
            { name: "action", in: "query", schema: { type: "string" } },
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          ],
          responses: { "200": { description: "Paginated audit logs" } },
        },
      },
      "/api/students": {
        get: {
          tags: ["Students"],
          summary: "List students with search, filters, and pagination (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [
            { name: "search", in: "query", schema: { type: "string" } },
            { name: "department", in: "query", schema: { type: "string" } },
            { name: "status", in: "query", schema: { type: "string" } },
            { name: "yearLevel", in: "query", schema: { type: "integer" } },
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
          ],
          responses: { "200": { description: "Paginated student list" } },
        },
        post: {
          tags: ["Students"],
          summary: "Create a new student account and profile (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/CreateStudentRequest" } },
            },
          },
          responses: {
            "201": { description: "Student created" },
            "409": { description: "Email or studentCode conflict" },
          },
        },
      },
      "/api/students/export": {
        get: {
          tags: ["Students"],
          summary: "Export filtered students as CSV (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          responses: { "200": { description: "CSV file download" } },
        },
      },
      "/api/students/{id}": {
        get: {
          tags: ["Students"],
          summary: "Get student details and enrollments (ADMIN or self)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
          responses: { "200": { description: "Student record" }, "404": { description: "Not found" } },
        },
        patch: {
          tags: ["Students"],
          summary: "Update student details (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
          responses: { "200": { description: "Student updated" } },
        },
        delete: {
          tags: ["Students"],
          summary: "Delete student and linked user account (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
          responses: { "200": { description: "Student deleted" } },
        },
      },
      "/api/courses": {
        get: {
          tags: ["Courses"],
          summary: "List courses with search, filters, and pagination (ADMIN, STUDENT)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [
            { name: "search", in: "query", schema: { type: "string" } },
            { name: "department", in: "query", schema: { type: "string" } },
            { name: "status", in: "query", schema: { type: "string" } },
            { name: "semester", in: "query", schema: { type: "string" } },
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
          ],
          responses: { "200": { description: "Paginated courses list" } },
        },
        post: {
          tags: ["Courses"],
          summary: "Create a course (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/CreateCourseRequest" } },
            },
          },
          responses: { "201": { description: "Course created" } },
        },
      },
      "/api/courses/export": {
        get: {
          tags: ["Courses"],
          summary: "Export filtered courses as CSV (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          responses: { "200": { description: "CSV file download" } },
        },
      },
      "/api/courses/{id}": {
        get: {
          tags: ["Courses"],
          summary: "Get course details (ADMIN also receives enrolled roster)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
          responses: { "200": { description: "Course details" } },
        },
        patch: {
          tags: ["Courses"],
          summary: "Update course (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
          responses: { "200": { description: "Course updated" } },
        },
        delete: {
          tags: ["Courses"],
          summary: "Delete course (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
          responses: { "200": { description: "Course deleted" } },
        },
      },
      "/api/enrollments": {
        get: {
          tags: ["Enrollments"],
          summary: "List enrollments with filters and pagination (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          responses: { "200": { description: "Paginated enrollments" } },
        },
        post: {
          tags: ["Enrollments"],
          summary: "Enroll a student in an open course (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/CreateEnrollmentRequest" } },
            },
          },
          responses: {
            "201": { description: "Enrolled successfully" },
            "400": { description: "Course closed or at capacity" },
            "409": { description: "Student already enrolled" },
          },
        },
      },
      "/api/enrollments/{id}": {
        patch: {
          tags: ["Enrollments"],
          summary: "Update enrollment status or grade (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
          responses: { "200": { description: "Enrollment updated" } },
        },
        delete: {
          tags: ["Enrollments"],
          summary: "Remove enrollment / unenroll student (ADMIN)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
          responses: { "200": { description: "Unenrolled successfully" } },
        },
      },
      "/api/student/profile": {
        get: {
          tags: ["Student Portal"],
          summary: "Get own student profile and credit summary (STUDENT)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          responses: { "200": { description: "Student profile" } },
        },
        patch: {
          tags: ["Student Portal"],
          summary: "Update own personal profile or password (STUDENT)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          responses: { "200": { description: "Profile updated" } },
        },
      },
      "/api/student/courses": {
        get: {
          tags: ["Student Portal"],
          summary: "Get own enrolled courses (STUDENT)",
          security: [{ BearerAuth: [] }, { CookieAuth: [] }],
          parameters: [
            { name: "search", in: "query", schema: { type: "string" } },
            { name: "status", in: "query", schema: { type: "string", enum: ["ENROLLED", "COMPLETED", "DROPPED"] } },
          ],
          responses: { "200": { description: "List of student enrollments" } },
        },
      },
    },
  };
}
