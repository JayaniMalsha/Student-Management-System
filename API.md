# Student Management System — REST API Documentation

- **Interactive Swagger UI**: `GET /api-docs`
- **OpenAPI 3.0.3 JSON**: `GET /api/docs`
- **Base URL**: `http://localhost:3000` (or your deployed URL)

## Authentication

All protected endpoints accept **either**:
1. **HttpOnly Cookie** `sms_access_token` (automatically set by `POST /api/auth/login` and `POST /api/auth/refresh`), or
2. **Bearer Header**: `Authorization: Bearer <accessToken>`

Standard error envelope:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | CONFLICT | RATE_LIMITED | INTERNAL_ERROR",
    "message": "Human readable explanation",
    "details": []
  }
}
```

---

## 1. System Endpoints

### `GET /api/health`
Checks application and PostgreSQL database connectivity.
- **Auth**: Public
- **200 Response**:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "database": "connected",
    "timestamp": "2026-12-08T07:00:00.000Z"
  }
}
```

### `GET /api/docs`
Returns the OpenAPI 3.0.3 JSON document for all endpoints.

---

## 2. Authentication Endpoints

### `POST /api/auth/login`
Rate-limited (`10 requests / 15 min` per IP + email). Verifies credentials, creates a hashed refresh token record in PostgreSQL, sets `sms_access_token` and `sms_refresh_token` HttpOnly cookies, and logs `LOGIN`.
- **Body**:
```json
{
  "email": "admin@ymba-edu.com",
  "password": "Admin@123456"
}
```
- **200 Response**:
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "email": "admin@ymba-edu.com", "role": "ADMIN", "studentProfile": null },
    "accessToken": "<jwt>",
    "refreshToken": "<jwt>"
  }
}
```

### `POST /api/auth/refresh`
Rate-limited (`30 requests / 15 min` per IP). Rotates the refresh token (revokes old token, stores new SHA-256 hash, detects reuse) and issues fresh access & refresh tokens.
- **Body** (optional if cookie `sms_refresh_token` is present):
```json
{
  "refreshToken": "<jwt>"
}
```

### `POST /api/auth/logout`
Revokes the refresh token in PostgreSQL, clears auth cookies, and logs `LOGOUT`.
- **Body** (optional if cookie is present): `{ "refreshToken": "<jwt>" }`

### `GET /api/auth/me`
Returns the authenticated user and linked student profile (if any).
- **Auth**: `ADMIN` or `STUDENT`

---

## 3. Admin Analytics & Audit Logs

### `GET /api/admin/stats`
Returns KPI counts (`totalStudents`, `activeStudents`, `totalCourses`, `openCourses`, `totalEnrollments`, `activeEnrollments`, `averageGpa`), department distribution, enrollment breakdown, recent enrollments, and recent audit logs.
- **Auth**: `ADMIN` only

### `GET /api/audit-logs`
Paginated audit log feed.
- **Auth**: `ADMIN` only
- **Query Params**: `search`, `entityType`, `action`, `page` (default `1`), `limit` (default `20`)

---

## 4. Students Endpoints

### `GET /api/students`
Paginated student list with search and filters.
- **Auth**: `ADMIN` only
- **Query Params**: `search`, `department`, `status` (`ACTIVE|INACTIVE|GRADUATED|SUSPENDED`), `yearLevel` (`1-6`), `page`, `limit`, `sortBy`, `sortOrder` (`asc|desc`)

### `POST /api/students`
Creates a `User` (role `STUDENT`, bcrypt-hashed password) and `Student` record inside a transaction.
- **Auth**: `ADMIN` only
- **Body**:
```json
{
  "email": "new.student@ymba-edu.com",
  "password": "Password@123",
  "studentCode": "STU-2026-099",
  "firstName": "Kasun",
  "lastName": "Perera",
  "department": "Computer Science",
  "yearLevel": 1,
  "status": "ACTIVE",
  "gpa": 3.75,
  "phone": "+94 77 000 0000",
  "address": "Colombo"
}
```

### `GET /api/students/export`
Downloads filtered students as RFC 4180 CSV (`students-export.csv`).
- **Auth**: `ADMIN` only

### `GET /api/students/{id}`
Returns student record with enrollments.
- **Auth**: `ADMIN` or `STUDENT` (only their own student `id`)

### `PATCH /api/students/{id}`
Updates student fields and optionally `isActive`.
- **Auth**: `ADMIN` only

### `DELETE /api/students/{id}`
Deletes the student and linked user account (cascading enrollments & refresh tokens).
- **Auth**: `ADMIN` only

---

## 5. Courses Endpoints

### `GET /api/courses`
Paginated course catalog with enrolled seat counts.
- **Auth**: `ADMIN` or `STUDENT`
- **Query Params**: `search`, `department`, `status` (`OPEN|CLOSED|ARCHIVED`), `semester`, `page`, `limit`

### `POST /api/courses`
Creates a new course.
- **Auth**: `ADMIN` only
- **Body**:
```json
{
  "code": "CS-310",
  "title": "Cloud Native Systems",
  "description": "Containers, Kubernetes, and observability.",
  "department": "Computer Science",
  "credits": 3,
  "instructor": "Dr. Elena Vance",
  "semester": "Fall 2026",
  "capacity": 40,
  "status": "OPEN"
}
```

### `GET /api/courses/export`
Downloads filtered courses as CSV (`courses-export.csv`).
- **Auth**: `ADMIN` only

### `GET /api/courses/{id}`
Returns course details. Admins also receive the enrolled student roster.
- **Auth**: `ADMIN` or `STUDENT`

### `PATCH /api/courses/{id}` / `DELETE /api/courses/{id}`
Updates or deletes a course.
- **Auth**: `ADMIN` only

---

## 6. Enrollments Endpoints

### `GET /api/enrollments`
Lists enrollments with `studentId`, `courseId`, `status`, `page`, `limit`.
- **Auth**: `ADMIN` only

### `POST /api/enrollments`
Enrolls a student into an `OPEN` course while enforcing capacity limits and duplicate prevention.
- **Auth**: `ADMIN` only
- **Body**:
```json
{
  "studentId": "<student-uuid>",
  "courseId": "<course-uuid>",
  "status": "ENROLLED"
}
```

### `PATCH /api/enrollments/{id}`
Updates enrollment `status` (`ENROLLED|COMPLETED|DROPPED`) and `grade`.
- **Auth**: `ADMIN` only

### `DELETE /api/enrollments/{id}`
Removes an enrollment (unenrolls student).
- **Auth**: `ADMIN` only

---

## 7. Student Self-Service Endpoints

### `GET /api/student/profile`
Returns the logged-in student's profile and credit summary (`enrolledCount`, `completedCount`, `totalCredits`).
- **Auth**: `STUDENT` only

### `PATCH /api/student/profile`
Updates personal fields (`firstName`, `lastName`, `phone`, `dateOfBirth`, `gender`, `address`) and optionally changes password (`currentPassword` + `newPassword`). Academic fields (`studentCode`, `department`, `gpa`, `status`, `role`) cannot be modified here.
- **Auth**: `STUDENT` only

### `GET /api/student/courses`
Lists courses enrolled by the logged-in student with optional `search` and `status` filters.
- **Auth**: `STUDENT` only
