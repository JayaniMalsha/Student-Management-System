import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { AppShell, type NavItem } from "@/components/AppShell";

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "dashboard" },
  { label: "Students", href: "/admin/students", icon: "students" },
  { label: "Courses", href: "/admin/courses", icon: "courses" },
  { label: "Enrollments", href: "/admin/enrollments", icon: "enrollments" },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: "audit" },
  { label: "API Docs", href: "/api-docs", icon: "docs" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?redirect=/admin");
  }
  if (session.role !== "ADMIN") {
    redirect("/student");
  }

  return (
    <AppShell userEmail={session.email} role="ADMIN" navItems={ADMIN_NAV}>
      {children}
    </AppShell>
  );
}
