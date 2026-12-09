# YMBA FutureGen — Student Management System

A full-stack Student Management System built with **Next.js 16 (App Router, TypeScript)**, **Tailwind CSS**, **Prisma ORM**, and **PostgreSQL**, secured with **JWT Access & Refresh Token authentication** and **server-side Role-Based Access Control (ADMIN, STUDENT)**.

## Key Features

- **JWT Authentication & Security**
  - Short-lived Access Tokens (`15m`) + rotating Refresh Tokens (`7d`) stored hashed (SHA-256) in PostgreSQL with reuse detection and revocation on logout.
  - Password hashing via `bcryptjs` (12 salt rounds).
  - Dual transport: `HttpOnly` cookies for browser sessions + `Authorization: Bearer <token>` for API clients.
  - Server-side RBAC enforced in both Next.js 16 `src/proxy.ts` and every API route handler (`requireAuth`).
  - Sliding-window rate limiting on `/api/auth/login` and `/api/auth/refresh`.
- **Admin Panel (`/admin`)**
  - **KPI Dashboard**: Student, course, enrollment, and GPA statistics, department distribution chart, recent enrollments, and live audit feed.
  - **Student Management**: Create, view, edit, and delete students with debounced search, department/status/year filters, pagination, and **CSV export**.
  - **Course Management**: Create, view roster, edit, and delete courses with search, department/status/semester filters, pagination, and **CSV export**.
  - **Enrollment Management**: Enroll students into open courses (enforcing capacity & duplicate checks), update grades/statuses, and unenroll.
  - **Audit Logs**: Filterable security & administrative audit trail.
- **Student Portal (`/student`)**
  - View academic overview, active/completed courses, earned credits, and GPA.
  - Filter enrolled courses and inspect grades/instructors.
  - Update personal profile details and change password with current password verification.
- **API Documentation & CI**
  - Interactive Swagger UI at `/api-docs` and OpenAPI 3.0.3 JSON at `/api/docs`.
  - Complete Markdown reference in [`API.md`](./API.md).
  - Automated Vitest suite and GitHub Actions CI pipeline (`.github/workflows/ci.yml`).

---

## Test Login Credentials (Seeded)

| Role | Email | Password | Portal |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@ymba-edu.com` | `Admin@123456` | `/admin` |
| **Student** | `student@ymba-edu.com` | `Student@123456` | `/student` |

Additional seeded student accounts (`maya.silva@ymba-edu.com`, `liam.fernando@ymba-edu.com`, etc.) also use password `Student@123456`.

---

## Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/student_management?schema=public` |
| `JWT_ACCESS_SECRET` | Secret key (32+ chars) for signing access JWTs | *(Required in production)* |
| `JWT_REFRESH_SECRET` | Secret key (32+ chars) for signing refresh JWTs | *(Required in production)* |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `NEXT_PUBLIC_APP_URL` | Public base URL of the app | `http://localhost:3000` |
| `COOKIE_SECURE` | Set `"true"` behind HTTPS in production | `false` |

---

## Quick Start with Docker (Recommended)

Run the entire stack (PostgreSQL 16 + migrations + database seeding + Next.js production server) with one command:

```bash
docker compose up --build
```

The application will be available at:
- **Web App**: `http://localhost:3000`
- **Swagger UI**: `http://localhost:3000/api-docs`
- **Health Check**: `http://localhost:3000/api/health`

---

## Local Development Setup (Without Docker)

### Prerequisites
- Node.js 20+ (tested on Node 22/24)
- PostgreSQL 15+

### Steps

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   ```

3. **Run database migrations & seed**:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   npm run db:seed
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

5. **Run verification checks**:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

---

## Production Deployment (Render + PostgreSQL)

1. **Create a PostgreSQL database** on [Neon](https://neon.tech), [Supabase](https://supabase.com), or Prisma Postgres and copy the connection string (`DATABASE_URL`).
2. **Push this repository to GitHub** (with `main`, `develop`, and `feature/*` branches).
3. **Import the project in Render**:
   - Add Environment Variables in Render Project Settings:
     - `DATABASE_URL` = your production PostgreSQL URL
     - `JWT_ACCESS_SECRET` = 64-char random hex string (`openssl rand -hex 32`)
     - `JWT_REFRESH_SECRET` = 64-char random hex string (`openssl rand -hex 32`)
     - `JWT_ACCESS_EXPIRES_IN` = `15m`
     - `JWT_REFRESH_EXPIRES_IN` = `7d`
     - `NEXT_PUBLIC_APP_URL` = ` https://student-management-system-779i.onrender.com/`
     - `COOKIE_SECURE` = `true`
4. **Run production migration & seed once** against your production `DATABASE_URL`:
   ```bash
   DATABASE_URL="your-prod-postgres-url" npx prisma migrate deploy
   DATABASE_URL="your-prod-postgres-url" npm run db:seed
   ```
6. **Live Application**

**Web Application:**
https://student-management-system-779i.onrender.com/

**Swagger API Documentation:**
 https://student-management-system-779i.onrender.com/api-docs

**OpenAPI JSON:**
https://student-management-system-779i.onrender.com/api/docs

---

## Git Branching Workflow

This repository follows a structured branching model:
- `main`: Stable, production-ready releases.
- `develop`: Integration branch for completed features.
- `feature/*`: Dedicated feature branches (`feature/database-setup`, `feature/auth`, `feature/admin-panel`, `feature/student-portal`, `feature/docs-docker-ci`) merged via pull request commits (`--no-ff`).
