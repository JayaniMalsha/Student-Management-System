"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import { Modal } from "@/components/Modal";
import { StatusBadge } from "@/components/StatusBadge";

interface EnrollmentRow {
  id: string;
  status: "ENROLLED" | "COMPLETED" | "DROPPED";
  grade: string | null;
  enrolledAt: string;
  student: {
    id: string;
    studentCode: string;
    firstName: string;
    lastName: string;
    department: string;
    user: { email: string };
  };
  course: {
    id: string;
    code: string;
    title: string;
    department: string;
    semester: string;
    credits: number;
    instructor: string;
  };
}

interface StudentOption {
  id: string;
  studentCode: string;
  firstName: string;
  lastName: string;
  department: string;
}

interface CourseOption {
  id: string;
  code: string;
  title: string;
  capacity: number;
  status: string;
  _count: { enrollments: number };
}

export default function AdminEnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [courseFilter, setCourseFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [enrollOpen, setEnrollOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<EnrollmentRow | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [enrollForm, setEnrollForm] = useState({
    studentId: "",
    courseId: "",
  });

  const [editForm, setEditForm] = useState({
    status: "ENROLLED",
    grade: "",
  });

  const fetchEnrollments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
      });
      if (courseFilter) params.set("courseId", courseFilter);
      if (statusFilter) params.set("status", statusFilter);

      const data = await apiFetch<{
        items: EnrollmentRow[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>(`/api/enrollments?${params.toString()}`);

      setEnrollments(data.items);
      setTotalPages(data.pagination.totalPages);
      setTotal(data.pagination.total);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load enrollments");
    } finally {
      setLoading(false);
    }
  }, [page, courseFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchEnrollments();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchEnrollments]);

  useEffect(() => {
    Promise.all([
      apiFetch<{ items: StudentOption[] }>("/api/students?limit=100"),
      apiFetch<{ items: CourseOption[] }>("/api/courses?limit=100"),
    ])
      .then(([sData, cData]) => {
        setStudents(sData.items);
        setCourses(cData.items);
      })
      .catch(() => {
        // Non-fatal background option load
      });
  }, []);

  function openEnrollModal() {
    setModalError(null);
    const openCourses = courses.filter((c) => c.status === "OPEN");
    setEnrollForm({
      studentId: students[0]?.id ?? "",
      courseId: openCourses[0]?.id ?? courses[0]?.id ?? "",
    });
    setEnrollOpen(true);
  }

  async function handleEnrollSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setModalError(null);
    try {
      await apiFetch("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({
          studentId: enrollForm.studentId,
          courseId: enrollForm.courseId,
        }),
      });
      setEnrollOpen(false);
      await fetchEnrollments();
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : "Enrollment failed");
    } finally {
      setSubmitting(false);
    }
  }

  function openEditModal(enr: EnrollmentRow) {
    setModalError(null);
    setEditForm({
      status: enr.status,
      grade: enr.grade ?? "",
    });
    setEditTarget(enr);
  }

  async function handleUpdateEnrollment(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setSubmitting(true);
    setModalError(null);
    try {
      await apiFetch(`/api/enrollments/${editTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: editForm.status,
          grade: editForm.grade || null,
        }),
      });
      setEditTarget(null);
      await fetchEnrollments();
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : "Failed to update enrollment");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUnenroll(id: string) {
    try {
      await apiFetch(`/api/enrollments/${id}`, { method: "DELETE" });
      await fetchEnrollments();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to remove enrollment");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Course Enrollments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Enroll students into open courses, update grades, and manage academic progress.
          </p>
        </div>
        <button
          type="button"
          onClick={openEnrollModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Enroll Student
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2">
        <select
          value={courseFilter}
          onChange={(e) => {
            setCourseFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.title}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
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

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Student</th>
                <th className="px-5 py-3.5 font-semibold">Course</th>
                <th className="px-5 py-3.5 font-semibold">Semester</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Grade</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-indigo-600" />
                  </td>
                </tr>
              ) : enrollments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No enrollments found.
                  </td>
                </tr>
              ) : (
                enrollments.map((enr) => (
                  <tr key={enr.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {enr.student.firstName} {enr.student.lastName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {enr.student.studentCode} · {enr.student.department}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs font-semibold text-indigo-600">
                        {enr.course.code}
                      </span>
                      <p className="font-medium text-slate-900">{enr.course.title}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{enr.course.semester}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={enr.status} />
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">
                      {enr.grade ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(enr)}
                          title="Update Grade / Status"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUnenroll(enr.id)}
                          title="Remove Enrollment"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3.5 text-sm">
          <p className="text-slate-500">
            Page <span className="font-semibold text-slate-800">{page}</span> of{" "}
            <span className="font-semibold text-slate-800">{totalPages}</span> ({total} total)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Enroll Modal */}
      <Modal
        open={enrollOpen}
        onClose={() => setEnrollOpen(false)}
        title="Enroll Student in Course"
        maxWidth="md"
      >
        {modalError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {modalError}
          </div>
        )}
        <form onSubmit={handleEnrollSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Student *
            </label>
            <select
              required
              value={enrollForm.studentId}
              onChange={(e) =>
                setEnrollForm({ ...enrollForm, studentId: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.studentCode} — {s.firstName} {s.lastName} ({s.department})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Course *
            </label>
            <select
              required
              value={enrollForm.courseId}
              onChange={(e) =>
                setEnrollForm({ ...enrollForm, courseId: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title} ({c._count.enrollments}/{c.capacity} · {c.status})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEnrollOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? "Enrolling..." : "Confirm Enrollment"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Grade / Status Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Update Enrollment"
        subtitle={
          editTarget
            ? `${editTarget.student.firstName} ${editTarget.student.lastName} · ${editTarget.course.code}`
            : ""
        }
        maxWidth="md"
      >
        {modalError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {modalError}
          </div>
        )}
        <form onSubmit={handleUpdateEnrollment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Status
            </label>
            <select
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="ENROLLED">ENROLLED</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="DROPPED">DROPPED</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Grade (e.g. A, A-, B+, C)
            </label>
            <input
              value={editForm.grade}
              onChange={(e) => setEditForm({ ...editForm, grade: e.target.value })}
              placeholder="Leave empty if in progress"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Update"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
