"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";

interface LoginResponse {
  user: {
    id: string;
    email: string;
    role: "ADMIN" | "STUDENT";
  };
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const isExpired = searchParams.get("expired") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(isExpired);

  useEffect(() => {
    if (!isExpired) return;
    let active = true;
    fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const json = await res.json();
          const role = json?.data?.user?.role;
          const fallback = role === "ADMIN" ? "/admin" : "/student";
          router.replace(redirectTarget || fallback);
          router.refresh();
          return;
        }
        setCheckingSession(false);
      })
      .catch(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [isExpired, redirectTarget, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await apiFetch<LoginResponse>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password }),
        },
        false
      );

      const defaultDestination = data.user.role === "ADMIN" ? "/admin" : "/student";
      const target =
        redirectTarget &&
        ((data.user.role === "ADMIN" && redirectTarget.startsWith("/admin")) ||
          (data.user.role === "STUDENT" && redirectTarget.startsWith("/student")))
          ? redirectTarget
          : defaultDestination;

      router.push(target);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Unable to sign in right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  function fillCredentials(role: "ADMIN" | "STUDENT") {
    setError(null);
    if (role === "ADMIN") {
      setEmail("admin@ymba-edu.com");
      setPassword("Admin@123456");
    } else {
      setEmail("student@ymba-edu.com");
      setPassword("Student@123456");
    }
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span className="text-sm font-medium text-slate-700">Restoring your session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 p-12 text-white">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/20 border border-indigo-400/30">
              <GraduationCap className="h-6 w-6 text-indigo-300" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight block">YMBA FutureGen</span>
              <span className="text-xs text-indigo-300">Student Management System</span>
            </div>
          </Link>
        </div>

        <div className="space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3.5 py-1 text-xs font-medium text-indigo-200 border border-indigo-400/20">
            <ShieldCheck className="h-3.5 w-3.5" />
            JWT Access & Refresh Token Security
          </div>
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            Academic operations, simplified and secured.
          </h1>
          <p className="text-indigo-200/90 text-sm leading-relaxed">
            Manage student records, course catalogs, enrollments, and academic progress from one unified role-based workspace.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <p className="text-sm font-semibold text-white">Admin Portal</p>
              <p className="mt-1 text-xs text-indigo-200/80">
                KPI analytics, student & course CRUD, enrollments, audit logs & CSV export.
              </p>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <p className="text-sm font-semibold text-white">Student Portal</p>
              <p className="mt-1 text-xs text-indigo-200/80">
                Personal profile management, enrolled courses, credits & grade tracking.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-indigo-300/80 border-t border-white/10 pt-6">
          <span>PostgreSQL + Prisma + Next.js App Router</span>
          <Link href="/api-docs" className="inline-flex items-center gap-1.5 hover:text-white transition-colors">
            <BookOpen className="h-3.5 w-3.5" />
            API Docs (Swagger)
          </Link>
        </div>
      </div>

      {/* Right Sign-in Panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center justify-between">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="font-bold text-slate-900">YMBA FutureGen</span>
            </Link>
            <Link
              href="/api-docs"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              API Docs
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in</h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your university credentials to access your dashboard.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@ymba-edu.com"
                    className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign in"
                )}
              </button>
            </form>

            {/* Quick-fill Demo Credentials for Evaluation */}
            <div className="mt-6 border-t border-slate-200 pt-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                <KeyRound className="h-3.5 w-3.5" />
                Seeded Demo Accounts
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fillCredentials("ADMIN")}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors"
                >
                  <span className="block text-xs font-semibold text-slate-800">Admin Demo</span>
                  <span className="block text-[11px] text-slate-500 truncate">
                    admin@ymba-edu.com
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => fillCredentials("STUDENT")}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors"
                >
                  <span className="block text-xs font-semibold text-slate-800">Student Demo</span>
                  <span className="block text-[11px] text-slate-500 truncate">
                    student@ymba-edu.com
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
