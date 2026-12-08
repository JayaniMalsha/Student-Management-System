"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Loader2,
  UserCheck,
} from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import { StatusBadge } from "@/components/StatusBadge";

interface StudentProfileResponse {
  profile: {
    id: string;
    studentCode: string;
    firstName: string;
    lastName: string;
    department: string;
    yearLevel: number;
    status: string;
    gpa: number | null;
    user: { email: string };
  };
  stats: {
    enrolledCount: number;
    completedCount: number;
    totalCredits: number;
  };
}

interface EnrollmentItem {
  id: string;
  status: string;
  grade: string | null;
  enrolledAt: string;
  course: {
    id: string;
    code: string;
    title: string;
    instructor: string;
    semester: string;
    credits: number;
  };
}

export default function StudentOverviewPage() {
  const [profileData, setProfileData] = useState<StudentProfileResponse | null>(null);
  const [courses, setCourses] = useState<EnrollmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<StudentProfileResponse>("/api/student/profile"),
      apiFetch<{ items: EnrollmentItem[] }>("/api/student/courses"),
    ])
      .then(([p, c]) => {
        setProfileData(p);
        setCourses(c.items);
      })
      .catch((err) => {
        setError(err instanceof ApiClientError ? err.message : "Failed to load student portal");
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

  if (error || !profileData) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error ?? "Unable to load student overview."}
      </div>
    );
  }

  const { profile, stats } = profileData;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-100">
              <GraduationCap className="h-3.5 w-3.5" />
              {profile.studentCode} · {profile.department}
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back, {profile.firstName} {profile.lastName}
            </h1>
            <p className="mt-1 text-sm text-indigo-200">
              Year {profile.yearLevel} · {profile.user.email}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/student/profile"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-indigo-900 hover:bg-indigo-50 transition-colors"
            >
              Update Profile
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Active Courses</span>
            <BookOpen className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{stats.enrolledCount}</p>
          <p className="mt-1 text-xs text-slate-500">Currently enrolled</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{stats.completedCount}</p>
          <p className="mt-1 text-xs text-slate-500">Finished courses</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Credits</span>
            <UserCheck className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{stats.totalCredits}</p>
          <p className="mt-1 text-xs text-slate-500">Registered credit hours</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Current GPA</span>
            <Award className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {profile.gpa !== null ? profile.gpa.toFixed(2) : "—"}
          </p>
          <div className="mt-1">
            <StatusBadge status={profile.status} />
          </div>
        </div>
      </div>

      {/* Course Snapshot */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">My Enrolled Courses</h2>
          <Link
            href="/student/courses"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all courses
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Course</th>
                <th className="px-6 py-3 font-semibold">Instructor</th>
                <th className="px-6 py-3 font-semibold">Semester</th>
                <th className="px-6 py-3 font-semibold">Credits</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    You are not enrolled in any courses yet.
                  </td>
                </tr>
              ) : (
                courses.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <span className="font-mono text-xs font-semibold text-indigo-600">
                        {item.course.code}
                      </span>
                      <p className="font-medium text-slate-900">{item.course.title}</p>
                    </td>
                    <td className="px-6 py-3.5 text-slate-700">{item.course.instructor}</td>
                    <td className="px-6 py-3.5 text-slate-600">{item.course.semester}</td>
                    <td className="px-6 py-3.5 text-slate-700">{item.course.credits}</td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-slate-800">
                      {item.grade ?? "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
