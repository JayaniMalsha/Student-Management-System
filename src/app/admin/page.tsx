"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  ClipboardCheck,
  Loader2,
  Users,
} from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import { StatusBadge } from "@/components/StatusBadge";

interface AdminStats {
  summary: {
    totalStudents: number;
    activeStudents: number;
    totalCourses: number;
    openCourses: number;
    totalEnrollments: number;
    activeEnrollments: number;
    averageGpa: number;
  };
  departmentDistribution: { department: string; count: number }[];
  enrollmentBreakdown: { status: string; count: number }[];
  recentEnrollments: {
    id: string;
    status: string;
    grade: string | null;
    enrolledAt: string;
    student: {
      id: string;
      studentCode: string;
      firstName: string;
      lastName: string;
    };
    course: {
      id: string;
      code: string;
      title: string;
    };
  }[];
  recentAuditLogs: {
    id: string;
    actorEmail: string;
    action: string;
    entityType: string;
    createdAt: string;
  }[];
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<AdminStats>("/api/admin/stats")
      .then(setStats)
      .catch((err) => {
        setError(err instanceof ApiClientError ? err.message : "Failed to load dashboard stats");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error ?? "Unable to load dashboard."}
      </div>
    );
  }

  const maxDeptCount = Math.max(
    1,
    ...stats.departmentDistribution.map((d) => d.count)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time overview of students, courses, enrollments, and security activity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/students"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Manage Students
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/admin/enrollments"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Enroll Student
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Students</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {stats.summary.totalStudents}
          </p>
          <p className="mt-1 text-xs text-emerald-600 font-medium">
            {stats.summary.activeStudents} currently active
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Courses</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {stats.summary.totalCourses}
          </p>
          <p className="mt-1 text-xs text-sky-600 font-medium">
            {stats.summary.openCourses} open for enrollment
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Enrollments</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <ClipboardCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {stats.summary.totalEnrollments}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-medium">
            {stats.summary.activeEnrollments} in progress
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Average GPA</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {stats.summary.averageGpa.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-medium">Out of 4.00 scale</p>
        </div>
      </div>

      {/* Distribution & Audit Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-slate-900">
              Students by Department
            </h2>
            <Link
              href="/admin/students"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              View directory
            </Link>
          </div>
          <div className="space-y-4">
            {stats.departmentDistribution.length === 0 ? (
              <p className="text-sm text-slate-500">No student records yet.</p>
            ) : (
              stats.departmentDistribution.map((item) => (
                <div key={item.department} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{item.department}</span>
                    <span className="font-semibold text-slate-900">{item.count}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{
                        width: `${Math.round((item.count / maxDeptCount) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Recent Audit Activity
              </h2>
            </div>
            <Link
              href="/admin/audit-logs"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Full audit log
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {stats.recentAuditLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <div className="min-w-0 pr-3">
                  <p className="font-medium text-slate-800 truncate">{log.action}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {log.actorEmail} · {log.entityType}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-slate-400">
                  {new Date(log.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Enrollments */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Recent Enrollments
          </h2>
          <Link
            href="/admin/enrollments"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            Manage all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Student</th>
                <th className="px-6 py-3 font-semibold">Course</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold">Grade</th>
                <th className="px-6 py-3 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.recentEnrollments.map((enr) => (
                <tr key={enr.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-slate-900">
                      {enr.student.firstName} {enr.student.lastName}
                    </p>
                    <p className="text-xs text-slate-500">{enr.student.studentCode}</p>
                  </td>
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-slate-900">{enr.course.code}</p>
                    <p className="text-xs text-slate-500">{enr.course.title}</p>
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge status={enr.status} />
                  </td>
                  <td className="px-6 py-3.5 text-slate-700 font-medium">
                    {enr.grade ?? "—"}
                  </td>
                  <td className="px-6 py-3.5 text-slate-500">
                    {new Date(enr.enrolledAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
