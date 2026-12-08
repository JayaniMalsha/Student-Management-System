import { PrismaClient, Role, StudentStatus, CourseStatus, EnrollmentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Student Management System database...");

  const adminPasswordHash = await bcrypt.hash("Admin@123456", 12);
  const studentPasswordHash = await bcrypt.hash("Student@123456", 12);

  // 1. Seed Admin User
  const admin = await prisma.user.upsert({
    where: { email: "admin@ymba-edu.com" },
    update: {
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      isActive: true,
    },
    create: {
      email: "admin@ymba-edu.com",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  // 2. Seed Courses
  const coursesData = [
    {
      code: "CS-101",
      title: "Introduction to Computer Science",
      description: "Foundational algorithms, problem-solving, and computational thinking.",
      department: "Computer Science",
      credits: 4,
      instructor: "Dr. Elena Vance",
      semester: "Fall 2026",
      capacity: 45,
      status: CourseStatus.OPEN,
    },
    {
      code: "CS-204",
      title: "Data Structures & Algorithms",
      description: "Trees, graphs, dynamic programming, and asymptotic complexity analysis.",
      department: "Computer Science",
      credits: 4,
      instructor: "Prof. Marcus Chen",
      semester: "Fall 2026",
      capacity: 40,
      status: CourseStatus.OPEN,
    },
    {
      code: "SE-210",
      title: "Full-Stack Web Engineering",
      description: "Modern TypeScript, REST APIs, relational databases, and container deployment.",
      department: "Software Engineering",
      credits: 3,
      instructor: "Dr. Priya Nair",
      semester: "Fall 2026",
      capacity: 35,
      status: CourseStatus.OPEN,
    },
    {
      code: "DS-301",
      title: "Applied Machine Learning",
      description: "Supervised and unsupervised learning, model evaluation, and neural networks.",
      department: "Data Science",
      credits: 4,
      instructor: "Dr. Alan Sterling",
      semester: "Fall 2026",
      capacity: 30,
      status: CourseStatus.OPEN,
    },
    {
      code: "DB-220",
      title: "Database Management Systems",
      description: "Relational algebra, SQL optimization, transactions, and indexing.",
      department: "Computer Science",
      credits: 3,
      instructor: "Prof. Sofia Rossi",
      semester: "Fall 2026",
      capacity: 40,
      status: CourseStatus.OPEN,
    },
    {
      code: "CY-320",
      title: "Network & Application Security",
      description: "Cryptography, authentication protocols, OWASP Top 10, and threat modeling.",
      department: "Cybersecurity",
      credits: 3,
      instructor: "Dr. Omar Farooq",
      semester: "Fall 2026",
      capacity: 25,
      status: CourseStatus.OPEN,
    },
    {
      code: "BA-105",
      title: "Technology Product Management",
      description: "Agile delivery, product strategy, user research, and metrics.",
      department: "Business Administration",
      credits: 3,
      instructor: "Prof. Claire Bennett",
      semester: "Fall 2026",
      capacity: 50,
      status: CourseStatus.OPEN,
    },
    {
      code: "AI-401",
      title: "Generative AI Systems",
      description: "Large language models, retrieval-augmented generation, and evaluation.",
      department: "Data Science",
      credits: 4,
      instructor: "Dr. Alan Sterling",
      semester: "Spring 2026",
      capacity: 25,
      status: CourseStatus.CLOSED,
    },
  ];

  const courses: Record<string, { id: string; code: string }> = {};
  for (const c of coursesData) {
    const course = await prisma.course.upsert({
      where: { code: c.code },
      update: c,
      create: c,
    });
    courses[c.code] = { id: course.id, code: course.code };
  }

  // 3. Seed Students
  const studentsData = [
    {
      email: "student@ymba-edu.com",
      studentCode: "STU-2026-001",
      firstName: "Aarav",
      lastName: "Perera",
      phone: "+94 77 123 4567",
      dateOfBirth: new Date("2003-04-15"),
      gender: "Male",
      address: "42 Galle Road, Colombo 03",
      department: "Computer Science",
      yearLevel: 3,
      status: StudentStatus.ACTIVE,
      gpa: 3.82,
    },
    {
      email: "maya.silva@ymba-edu.com",
      studentCode: "STU-2026-002",
      firstName: "Maya",
      lastName: "Silva",
      phone: "+94 71 234 5678",
      dateOfBirth: new Date("2004-08-22"),
      gender: "Female",
      address: "18 Kandy Road, Kadawatha",
      department: "Software Engineering",
      yearLevel: 2,
      status: StudentStatus.ACTIVE,
      gpa: 3.91,
    },
    {
      email: "liam.fernando@ymba-edu.com",
      studentCode: "STU-2026-003",
      firstName: "Liam",
      lastName: "Fernando",
      phone: "+94 76 345 6789",
      dateOfBirth: new Date("2002-11-05"),
      gender: "Male",
      address: "75 Lake Drive, Colombo 08",
      department: "Data Science",
      yearLevel: 4,
      status: StudentStatus.ACTIVE,
      gpa: 3.67,
    },
    {
      email: "zara.khan@ymba-edu.com",
      studentCode: "STU-2026-004",
      firstName: "Zara",
      lastName: "Khan",
      phone: "+94 77 456 7890",
      dateOfBirth: new Date("2004-01-30"),
      gender: "Female",
      address: "12 Park Street, Colombo 02",
      department: "Cybersecurity",
      yearLevel: 2,
      status: StudentStatus.ACTIVE,
      gpa: 3.74,
    },
    {
      email: "noah.jayawardena@ymba-edu.com",
      studentCode: "STU-2026-005",
      firstName: "Noah",
      lastName: "Jayawardena",
      phone: "+94 70 567 8901",
      dateOfBirth: new Date("2005-03-12"),
      gender: "Male",
      address: "90 High Level Road, Nugegoda",
      department: "Computer Science",
      yearLevel: 1,
      status: StudentStatus.ACTIVE,
      gpa: 3.45,
    },
    {
      email: "elena.wickramasinghe@ymba-edu.com",
      studentCode: "STU-2026-006",
      firstName: "Elena",
      lastName: "Wickramasinghe",
      phone: "+94 77 678 9012",
      dateOfBirth: new Date("2001-07-19"),
      gender: "Female",
      address: "33 Temple Road, Kandy",
      department: "Business Administration",
      yearLevel: 4,
      status: StudentStatus.GRADUATED,
      gpa: 3.88,
    },
    {
      email: "kavindu.bandara@ymba-edu.com",
      studentCode: "STU-2026-007",
      firstName: "Kavindu",
      lastName: "Bandara",
      phone: "+94 71 789 0123",
      dateOfBirth: new Date("2003-09-25"),
      gender: "Male",
      address: "55 Negombo Road, Wattala",
      department: "Software Engineering",
      yearLevel: 3,
      status: StudentStatus.ACTIVE,
      gpa: 3.52,
    },
    {
      email: "nisha.ratnayake@ymba-edu.com",
      studentCode: "STU-2026-008",
      firstName: "Nisha",
      lastName: "Ratnayake",
      phone: "+94 76 890 1234",
      dateOfBirth: new Date("2004-06-14"),
      gender: "Female",
      address: "27 Reid Avenue, Colombo 07",
      department: "Data Science",
      yearLevel: 2,
      status: StudentStatus.INACTIVE,
      gpa: 3.15,
    },
    {
      email: "ryan.desilva@ymba-edu.com",
      studentCode: "STU-2026-009",
      firstName: "Ryan",
      lastName: "De Silva",
      phone: "+94 77 901 2345",
      dateOfBirth: new Date("2003-12-03"),
      gender: "Male",
      address: "101 Marine Drive, Dehiwala",
      department: "Cybersecurity",
      yearLevel: 3,
      status: StudentStatus.ACTIVE,
      gpa: 3.63,
    },
    {
      email: "amaya.gunasekara@ymba-edu.com",
      studentCode: "STU-2026-010",
      firstName: "Amaya",
      lastName: "Gunasekara",
      phone: "+94 72 012 3456",
      dateOfBirth: new Date("2005-05-08"),
      gender: "Female",
      address: "64 Flower Road, Colombo 07",
      department: "Business Administration",
      yearLevel: 1,
      status: StudentStatus.ACTIVE,
      gpa: 3.79,
    },
    {
      email: "devon.mendiz@ymba-edu.com",
      studentCode: "STU-2026-011",
      firstName: "Devon",
      lastName: "Mendis",
      phone: "+94 77 112 2334",
      dateOfBirth: new Date("2002-02-18"),
      gender: "Male",
      address: "8 Ward Place, Colombo 07",
      department: "Computer Science",
      yearLevel: 4,
      status: StudentStatus.SUSPENDED,
      gpa: 2.35,
    },
    {
      email: "tara.senanayake@ymba-edu.com",
      studentCode: "STU-2026-012",
      firstName: "Tara",
      lastName: "Senanayake",
      phone: "+94 71 223 3445",
      dateOfBirth: new Date("2004-10-11"),
      gender: "Female",
      address: "19 Havelock Road, Colombo 05",
      department: "Software Engineering",
      yearLevel: 2,
      status: StudentStatus.ACTIVE,
      gpa: 3.94,
    },
  ];

  const students: Record<string, { id: string; code: string }> = {};
  for (const s of studentsData) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {
        role: Role.STUDENT,
        isActive: s.status !== StudentStatus.SUSPENDED,
      },
      create: {
        email: s.email,
        passwordHash: studentPasswordHash,
        role: Role.STUDENT,
        isActive: s.status !== StudentStatus.SUSPENDED,
      },
    });

    const student = await prisma.student.upsert({
      where: { studentCode: s.studentCode },
      update: {
        firstName: s.firstName,
        lastName: s.lastName,
        phone: s.phone,
        dateOfBirth: s.dateOfBirth,
        gender: s.gender,
        address: s.address,
        department: s.department,
        yearLevel: s.yearLevel,
        status: s.status,
        gpa: s.gpa,
      },
      create: {
        userId: user.id,
        studentCode: s.studentCode,
        firstName: s.firstName,
        lastName: s.lastName,
        phone: s.phone,
        dateOfBirth: s.dateOfBirth,
        gender: s.gender,
        address: s.address,
        department: s.department,
        yearLevel: s.yearLevel,
        status: s.status,
        gpa: s.gpa,
      },
    });

    students[s.studentCode] = { id: student.id, code: student.studentCode };
  }

  // 4. Seed Enrollments
  const enrollmentsData = [
    { studentCode: "STU-2026-001", courseCode: "CS-204", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-001", courseCode: "SE-210", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-001", courseCode: "DB-220", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-001", courseCode: "CS-101", status: EnrollmentStatus.COMPLETED, grade: "A" },
    { studentCode: "STU-2026-002", courseCode: "SE-210", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-002", courseCode: "CS-204", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-003", courseCode: "DS-301", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-003", courseCode: "AI-401", status: EnrollmentStatus.COMPLETED, grade: "A-" },
    { studentCode: "STU-2026-004", courseCode: "CY-320", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-004", courseCode: "DB-220", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-005", courseCode: "CS-101", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-007", courseCode: "SE-210", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-009", courseCode: "CY-320", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-010", courseCode: "BA-105", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-012", courseCode: "SE-210", status: EnrollmentStatus.ENROLLED, grade: null },
    { studentCode: "STU-2026-012", courseCode: "DS-301", status: EnrollmentStatus.ENROLLED, grade: null },
  ];

  for (const e of enrollmentsData) {
    const student = students[e.studentCode];
    const course = courses[e.courseCode];
    if (!student || !course) continue;

    await prisma.enrollment.upsert({
      where: {
        studentId_courseId: {
          studentId: student.id,
          courseId: course.id,
        },
      },
      update: {
        status: e.status,
        grade: e.grade,
      },
      create: {
        studentId: student.id,
        courseId: course.id,
        status: e.status,
        grade: e.grade,
      },
    });
  }

  // 5. Initial Audit Log (only if empty)
  const existingLogs = await prisma.auditLog.count();
  if (existingLogs === 0) {
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        actorEmail: admin.email,
        action: "SYSTEM_SEED",
        entityType: "SYSTEM",
        details: {
          studentsSeeded: studentsData.length,
          coursesSeeded: coursesData.length,
          enrollmentsSeeded: enrollmentsData.length,
        },
      },
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
