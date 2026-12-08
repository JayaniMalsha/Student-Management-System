import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { AppShell, type NavItem } from "@/components/AppShell";

const STUDENT_NAV: NavItem[] = [
  { label: "Overview", href: "/student", icon: "dashboard" },
  { label: "My Courses", href: "/student/courses", icon: "courses" },
  { label: "My Profile", href: "/student/profile", icon: "profile" },
  { label: "API Docs", href: "/api-docs", icon: "docs" },
];

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?redirect=/student");
  }
  if (session.role !== "STUDENT") {
    redirect("/admin");
  }

  return (
    <AppShell userEmail={session.email} role="STUDENT" navItems={STUDENT_NAV}>
      {children}
    </AppShell>
  );
}
