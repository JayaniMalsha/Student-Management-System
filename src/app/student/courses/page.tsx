"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, Loader2, Search } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import { StatusBadge } from "@/components/StatusBadge";

interface StudentCourseItem {
  id: string;
  status: "ENROLLED" | "COMPLETED" | "DROPPED";
  grade: string | null;
  enrolledAt: string;
  course: {
    id: string;
    code: string;
    title: string;
    description: string | null;
    department: string;
    credits: number;
    instructor: string;
    semester: string;
  };
}

export default function StudentCoursesPage() {
  const [items, setItems] = useState<StudentCourseItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);

      const data = await apiFetch<{ items: StudentCourseItem[] }>(
        `/api/student/courses?${params.toString()}`
      );
      setItems(data.items);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load courses");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchCourses, 250);
    return () => clearTimeout(timer);
  }, [fetchCourses]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Courses</h1>
        <p className="mt-1 text-sm text-slate-500">
          View your enrolled, completed, and past courses along with grades and credits.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by course code, title, or instructor..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="ENROLLED">ENROLLED</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="DROPPED">DROPPED</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No courses match your filters.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((enr) => (
            <div
              key={enr.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="font-mono text-xs font-semibold text-indigo-600">
                        {enr.course.code}
                      </span>
                      <p className="text-xs text-slate-500">{enr.course.department}</p>
                    </div>
                  </div>
                  <StatusBadge status={enr.status} />
                </div>

                <h2 className="mt-4 text-lg font-semibold text-slate-900">
                  {enr.course.title}
                </h2>
                {enr.course.description && (
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">
                    {enr.course.description}
                  </p>
                )}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-xs">
                <div>
                  <span className="block text-slate-400">Instructor</span>
                  <span className="font-medium text-slate-800">{enr.course.instructor}</span>
                </div>
                <div>
                  <span className="block text-slate-400">Semester / Credits</span>
                  <span className="font-medium text-slate-800">
                    {enr.course.semester} ({enr.course.credits} cr)
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-slate-400">Grade</span>
                  <span className="font-bold text-slate-900">{enr.grade ?? "Pending"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
