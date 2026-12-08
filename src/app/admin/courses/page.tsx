"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import { Modal } from "@/components/Modal";
import { StatusBadge } from "@/components/StatusBadge";

interface CourseRow {
  id: string;
  code: string;
  title: string;
  description: string | null;
  department: string;
  credits: number;
  instructor: string;
  semester: string;
  capacity: number;
  status: "OPEN" | "CLOSED" | "ARCHIVED";
  _count: {
    enrollments: number;
  };
}

interface CourseDetail extends CourseRow {
  enrollments: {
    id: string;
    status: string;
    grade: string | null;
    student: {
      id: string;
      studentCode: string;
      firstName: string;
      lastName: string;
      department: string;
      user: { email: string };
    };
  }[];
}

interface CoursesApiResponse {
  items: CourseRow[];
  departments: string[];
  semesters: string[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [semesters, setSemesters] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<CourseRow | null>(null);
  const [viewTarget, setViewTarget] = useState<CourseDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CourseRow | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [form, setForm] = useState({
    code: "",
    title: "",
    description: "",
    department: "Computer Science",
    credits: "3",
    instructor: "",
    semester: "Fall 2026",
    capacity: "40",
    status: "OPEN",
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (deptFilter) params.set("department", deptFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (semesterFilter) params.set("semester", semesterFilter);

      const data = await apiFetch<CoursesApiResponse>(`/api/courses?${params.toString()}`);
      setCourses(data.items);
      setDepartments(data.departments);
      setSemesters(data.semesters);
      setTotalPages(data.pagination.totalPages);
      setTotal(data.pagination.total);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load courses");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, deptFilter, statusFilter, semesterFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchCourses();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchCourses]);

  function openCreateModal() {
    setModalError(null);
    setForm({
      code: "",
      title: "",
      description: "",
      department: "Computer Science",
      credits: "3",
      instructor: "",
      semester: "Fall 2026",
      capacity: "40",
      status: "OPEN",
    });
    setCreateOpen(true);
  }

  function openEditModal(course: CourseRow) {
    setModalError(null);
    setForm({
      code: course.code,
      title: course.title,
      description: course.description ?? "",
      department: course.department,
      credits: String(course.credits),
      instructor: course.instructor,
      semester: course.semester,
      capacity: String(course.capacity),
      status: course.status,
    });
    setEditTarget(course);
  }

  async function openViewModal(course: CourseRow) {
    try {
      const data = await apiFetch<{ course: CourseDetail }>(`/api/courses/${course.id}`);
      setViewTarget(data.course);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load course details");
    }
  }

  async function handleSaveCourse(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setModalError(null);
    const payload = {
      code: form.code,
      title: form.title,
      description: form.description || null,
      department: form.department,
      credits: Number(form.credits),
      instructor: form.instructor,
      semester: form.semester,
      capacity: Number(form.capacity),
      status: form.status,
    };

    try {
      if (editTarget) {
        await apiFetch(`/api/courses/${editTarget.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setEditTarget(null);
      } else {
        await apiFetch("/api/courses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setCreateOpen(false);
      }
      await fetchCourses();
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : "Failed to save course");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/courses/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await fetchCourses();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to delete course");
      setDeleteTarget(null);
    } finally {
      setSubmitting(false);
    }
  }

  function handleExportCsv() {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (deptFilter) params.set("department", deptFilter);
    if (statusFilter) params.set("status", statusFilter);
    if (semesterFilter) params.set("semester", semesterFilter);
    const link = document.createElement("a");
    link.href = `/api/courses/export?${params.toString()}`;
    link.download = "courses-export.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Course Catalog
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage courses, capacities, instructors, and enrolled student rosters.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Download className="h-4 w-4 text-slate-500" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Course
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code, title, or instructor..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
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
          <option value="OPEN">OPEN</option>
          <option value="CLOSED">CLOSED</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>

        <select
          value={semesterFilter}
          onChange={(e) => {
            setSemesterFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Semesters</option>
          {semesters.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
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
                <th className="px-5 py-3.5 font-semibold">Course</th>
                <th className="px-5 py-3.5 font-semibold">Department</th>
                <th className="px-5 py-3.5 font-semibold">Instructor</th>
                <th className="px-5 py-3.5 font-semibold">Semester</th>
                <th className="px-5 py-3.5 font-semibold">Credits</th>
                <th className="px-5 py-3.5 font-semibold">Seats</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-indigo-600" />
                  </td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No courses found.
                  </td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs font-semibold text-indigo-600">
                        {c.code}
                      </span>
                      <p className="font-semibold text-slate-900">{c.title}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{c.department}</td>
                    <td className="px-5 py-3.5 text-slate-700">{c.instructor}</td>
                    <td className="px-5 py-3.5 text-slate-600">{c.semester}</td>
                    <td className="px-5 py-3.5 text-slate-700">{c.credits}</td>
                    <td className="px-5 py-3.5 text-slate-700 font-medium">
                      {c._count.enrollments} / {c.capacity}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openViewModal(c)}
                          title="View Roster"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          title="Edit Course"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          title="Delete Course"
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

      {/* Create / Edit Modal */}
      <Modal
        open={createOpen || Boolean(editTarget)}
        onClose={() => {
          setCreateOpen(false);
          setEditTarget(null);
        }}
        title={editTarget ? `Edit Course · ${editTarget.code}` : "Create New Course"}
        maxWidth="2xl"
      >
        {modalError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {modalError}
          </div>
        )}
        <form onSubmit={handleSaveCourse} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Course Code *
            </label>
            <input
              required
              placeholder="CS-305"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Department *
            </label>
            <input
              required
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Course Title *
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Instructor *
            </label>
            <input
              required
              value={form.instructor}
              onChange={(e) => setForm({ ...form, instructor: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Semester *
            </label>
            <input
              required
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Credits
            </label>
            <input
              type="number"
              min="1"
              max="12"
              required
              value={form.credits}
              onChange={(e) => setForm({ ...form, credits: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Capacity
            </label>
            <input
              type="number"
              min="1"
              max="500"
              required
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="OPEN">OPEN</option>
              <option value="CLOSED">CLOSED</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setCreateOpen(false);
                setEditTarget(null);
              }}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? "Saving..." : editTarget ? "Save Changes" : "Create Course"}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Roster Modal */}
      <Modal
        open={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget ? `${viewTarget.code} — ${viewTarget.title}` : ""}
        subtitle={
          viewTarget
            ? `${viewTarget.instructor} · ${viewTarget.semester} · ${viewTarget._count.enrollments}/${viewTarget.capacity} enrolled`
            : ""
        }
        maxWidth="2xl"
      >
        {viewTarget && (
          <div className="space-y-4">
            {viewTarget.description && (
              <p className="text-sm text-slate-600">{viewTarget.description}</p>
            )}
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-3">
                Enrolled Students ({viewTarget.enrollments.length})
              </h4>
              {viewTarget.enrollments.length === 0 ? (
                <p className="text-sm text-slate-500">No students enrolled yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {viewTarget.enrollments.map((enr) => (
                    <div
                      key={enr.id}
                      className="flex items-center justify-between px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {enr.student.firstName} {enr.student.lastName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {enr.student.studentCode} · {enr.student.user.email}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {enr.grade && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                            {enr.grade}
                          </span>
                        )}
                        <StatusBadge status={enr.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Course"
        maxWidth="md"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-slate-900">
            {deleteTarget?.code} ({deleteTarget?.title})
          </span>
          ? All associated enrollments will also be removed.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleDeleteConfirm}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {submitting ? "Deleting..." : "Delete Course"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
