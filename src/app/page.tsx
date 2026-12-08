import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getServerSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getServerSession();
  if (session) {
    redirect(session.role === "ADMIN" ? "/admin" : "/student");
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold text-slate-900">YMBA FutureGen</span>
              <span className="hidden sm:inline text-slate-400 mx-2">·</span>
              <span className="hidden sm:inline text-sm text-slate-500">
                Student Management System
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/api-docs"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <BookOpen className="h-4 w-4 text-slate-500" />
              API Docs
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Sign in
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto flex w-full max-w-6xl flex-col justify-center px-4 py-16 sm:px-6">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Role-Based Academic Portal
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Manage students, courses, and enrollments with confidence.
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            A full-stack Next.js & PostgreSQL platform featuring JWT access and refresh token authentication, server-side RBAC, interactive Swagger API documentation, audit logging, and CSV exports.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              Launch Portal
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/api-docs"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <BookOpen className="h-4 w-4 text-indigo-600" />
              Explore OpenAPI Docs
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              JWT & Token Rotation
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Short-lived access tokens paired with hashed, revocable refresh tokens and server-side RBAC.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Admin Control Center
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Live KPI dashboard, searchable & paginated student/course directories, enrollment management, and CSV export.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Student Self-Service
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Dedicated student portal to view enrolled courses, credits, grades, and update personal profile details.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
