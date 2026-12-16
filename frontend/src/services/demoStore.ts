import type {
  AcademicCatalog,
  Announcement,
  AppNotification,
  AttendanceRecord,
  AttendanceSession,
  AuditLog,
  AuthUser,
  CampusLocation,
  Examination,
  FacultyRecord,
  GradingRule,
  MarkRecord,
  RejectedLocationAttempt,
  StudentRecord,
  SubjectAttendanceSummary,
  TimetableSlot,
} from '../types';

const STORAGE_KEY = 'student_ams_demo_db_v1';

interface DemoUserRecord extends AuthUser {
  password: string;
  is_active: number;
}

interface DemoDb {
  users: DemoUserRecord[];
  catalog: AcademicCatalog;
  students: StudentRecord[];
  faculty: FacultyRecord[];
  timetable: TimetableSlot[];
  attendanceSessions: AttendanceSession[];
  attendanceRecords: AttendanceRecord[];
  rejectedAttempts: RejectedLocationAttempt[];
  examinations: Examination[];
  marks: MarkRecord[];
  announcements: Announcement[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
}

const DEFAULT_GRADING_RULES: GradingRule[] = [
  { grade: 'O', minPercentage: 90, label: 'Outstanding' },
  { grade: 'A+', minPercentage: 80, label: 'Excellent' },
  { grade: 'A', minPercentage: 70, label: 'Very Good' },
  { grade: 'B+', minPercentage: 60, label: 'Good' },
  { grade: 'B', minPercentage: 50, label: 'Above Average' },
  { grade: 'C', minPercentage: 40, label: 'Average' },
  { grade: 'F', minPercentage: 0, label: 'Fail' },
];

export function calculateHaversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

function createInitialDb(): DemoDb {
  const todayStr = new Date().toISOString().slice(0, 10);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  const users: DemoUserRecord[] = [
    {
      id: 1,
      email: 'admin@studentams.edu',
      password: 'Password@123',
      fullName: 'Dr. Arvind Mehta',
      role: 'ADMIN',
      phone: '+91-98100-10001',
      is_active: 1,
    },
    {
      id: 2,
      email: 'priya.sharma@studentams.edu',
      password: 'Password@123',
      fullName: 'Prof. Priya Sharma',
      role: 'FACULTY',
      phone: '+91-98100-20001',
      facultyId: 1,
      employeeCode: 'FAC-CSE-101',
      departmentId: 1,
      is_active: 1,
    },
    {
      id: 3,
      email: 'rohan.verma@studentams.edu',
      password: 'Password@123',
      fullName: 'Dr. Rohan Verma',
      role: 'FACULTY',
      phone: '+91-98100-20002',
      facultyId: 2,
      employeeCode: 'FAC-CSE-102',
      departmentId: 1,
      is_active: 1,
    },
    {
      id: 4,
      email: 'ananya.iyer@studentams.edu',
      password: 'Password@123',
      fullName: 'Prof. Ananya Iyer',
      role: 'FACULTY',
      phone: '+91-98100-20003',
      facultyId: 3,
      employeeCode: 'FAC-ECE-101',
      departmentId: 2,
      is_active: 1,
    },
    {
      id: 5,
      email: 'aarav.patel@studentams.edu',
      password: 'Password@123',
      fullName: 'Aarav Patel',
      role: 'STUDENT',
      phone: '+91-98200-30001',
      studentId: 1,
      rollNumber: 'CSE24A001',
      departmentId: 1,
      courseId: 1,
      semesterId: 1,
      sectionId: 1,
      is_active: 1,
    },
    {
      id: 6,
      email: 'diya.nair@studentams.edu',
      password: 'Password@123',
      fullName: 'Diya Nair',
      role: 'STUDENT',
      phone: '+91-98200-30002',
      studentId: 2,
      rollNumber: 'CSE24A002',
      departmentId: 1,
      courseId: 1,
      semesterId: 1,
      sectionId: 1,
      is_active: 1,
    },
    {
      id: 7,
      email: 'kabir.singh@studentams.edu',
      password: 'Password@123',
      fullName: 'Kabir Singh',
      role: 'STUDENT',
      phone: '+91-98200-30003',
      studentId: 3,
      rollNumber: 'CSE24A003',
      departmentId: 1,
      courseId: 1,
      semesterId: 1,
      sectionId: 1,
      is_active: 1,
    },
    {
      id: 8,
      email: 'meera.joshi@studentams.edu',
      password: 'Password@123',
      fullName: 'Meera Joshi',
      role: 'STUDENT',
      phone: '+91-98200-30004',
      studentId: 4,
      rollNumber: 'CSE24A004',
      departmentId: 1,
      courseId: 1,
      semesterId: 1,
      sectionId: 1,
      is_active: 1,
    },
  ];

  const catalog: AcademicCatalog = {
    departments: [
      {
        id: 1,
        code: 'CSE',
        name: 'Computer Science & Engineering',
        hod_name: 'Dr. Rohan Verma',
        description: 'Software Engineering, AI, Distributed Systems, and Core Computing',
        is_active: 1,
      },
      {
        id: 2,
        code: 'ECE',
        name: 'Electronics & Communication',
        hod_name: 'Dr. Sunita Kulkarni',
        description: 'VLSI Design, Signal Processing, and Embedded IoT Systems',
        is_active: 1,
      },
      {
        id: 3,
        code: 'MECH',
        name: 'Mechanical Engineering',
        hod_name: 'Dr. Vikram Desai',
        description: 'Thermodynamics, Robotics, and Precision Manufacturing',
        is_active: 1,
      },
    ],
    courses: [
      {
        id: 1,
        department_id: 1,
        code: 'BTECH-CSE',
        name: 'B.Tech Computer Science & Engineering',
        degree_type: 'B.Tech',
        duration_semesters: 8,
        department_name: 'Computer Science & Engineering',
        department_code: 'CSE',
        is_active: 1,
      },
      {
        id: 2,
        department_id: 2,
        code: 'BTECH-ECE',
        name: 'B.Tech Electronics & Communication',
        degree_type: 'B.Tech',
        duration_semesters: 8,
        department_name: 'Electronics & Communication',
        department_code: 'ECE',
        is_active: 1,
      },
      {
        id: 3,
        department_id: 1,
        code: 'MTECH-AI',
        name: 'M.Tech Artificial Intelligence',
        degree_type: 'M.Tech',
        duration_semesters: 4,
        department_name: 'Computer Science & Engineering',
        department_code: 'CSE',
        is_active: 1,
      },
    ],
    semesters: [
      {
        id: 1,
        course_id: 1,
        semester_number: 5,
        name: 'Semester 5',
        academic_year: '2026-27',
        is_current: 1,
        course_name: 'B.Tech Computer Science & Engineering',
        department_id: 1,
      },
      {
        id: 2,
        course_id: 1,
        semester_number: 3,
        name: 'Semester 3',
        academic_year: '2026-27',
        is_current: 1,
        course_name: 'B.Tech Computer Science & Engineering',
        department_id: 1,
      },
      {
        id: 3,
        course_id: 2,
        semester_number: 5,
        name: 'Semester 5',
        academic_year: '2026-27',
        is_current: 1,
        course_name: 'B.Tech Electronics & Communication',
        department_id: 2,
      },
    ],
    sections: [
      {
        id: 1,
        semester_id: 1,
        name: 'Section A',
        capacity: 60,
        room_number: 'LH-301',
        semester_name: 'Semester 5',
        semester_number: 5,
        course_id: 1,
        department_id: 1,
      },
      {
        id: 2,
        semester_id: 1,
        name: 'Section B',
        capacity: 60,
        room_number: 'LH-302',
        semester_name: 'Semester 5',
        semester_number: 5,
        course_id: 1,
        department_id: 1,
      },
      {
        id: 3,
        semester_id: 3,
        name: 'Section A',
        capacity: 50,
        room_number: 'EC-101',
        semester_name: 'Semester 5',
        semester_number: 5,
        course_id: 2,
        department_id: 2,
      },
    ],
    subjects: [
      {
        id: 1,
        department_id: 1,
        course_id: 1,
        semester_id: 1,
        code: 'CS501',
        name: 'Database Management Systems',
        credits: 4,
        subject_type: 'THEORY',
        max_internal_marks: 40,
        max_external_marks: 60,
        passing_marks: 40,
        department_code: 'CSE',
        department_name: 'Computer Science & Engineering',
        course_name: 'B.Tech Computer Science & Engineering',
        semester_name: 'Semester 5',
      },
      {
        id: 2,
        department_id: 1,
        course_id: 1,
        semester_id: 1,
        code: 'CS502',
        name: 'Operating Systems',
        credits: 4,
        subject_type: 'THEORY',
        max_internal_marks: 40,
        max_external_marks: 60,
        passing_marks: 40,
        department_code: 'CSE',
        department_name: 'Computer Science & Engineering',
        course_name: 'B.Tech Computer Science & Engineering',
        semester_name: 'Semester 5',
      },
      {
        id: 3,
        department_id: 1,
        course_id: 1,
        semester_id: 1,
        code: 'CS503',
        name: 'Computer Networks',
        credits: 4,
        subject_type: 'THEORY',
        max_internal_marks: 40,
        max_external_marks: 60,
        passing_marks: 40,
        department_code: 'CSE',
        department_name: 'Computer Science & Engineering',
        course_name: 'B.Tech Computer Science & Engineering',
        semester_name: 'Semester 5',
      },
      {
        id: 4,
        department_id: 1,
        course_id: 1,
        semester_id: 1,
        code: 'CS504L',
        name: 'Full-Stack Web Engineering Lab',
        credits: 2,
        subject_type: 'LAB',
        max_internal_marks: 50,
        max_external_marks: 50,
        passing_marks: 40,
        department_code: 'CSE',
        department_name: 'Computer Science & Engineering',
        course_name: 'B.Tech Computer Science & Engineering',
        semester_name: 'Semester 5',
      },
      {
        id: 5,
        department_id: 2,
        course_id: 2,
        semester_id: 3,
        code: 'EC501',
        name: 'Microcontrollers & Embedded IoT',
        credits: 4,
        subject_type: 'THEORY',
        max_internal_marks: 40,
        max_external_marks: 60,
        passing_marks: 40,
        department_code: 'ECE',
        department_name: 'Electronics & Communication',
        course_name: 'B.Tech Electronics & Communication',
        semester_name: 'Semester 5',
      },
    ],
    campusLocations: [
      {
        id: 1,
        name: 'Main Academic Campus - Block A',
        code: 'CAMPUS-MAIN',
        latitude: 12.9715987,
        longitude: 77.5945627,
        radius_meters: 100,
        address: 'Central University Campus, Academic Block A',
        is_primary: 1,
        is_active: 1,
      },
      {
        id: 2,
        name: 'Engineering Innovation Lab Wing',
        code: 'CAMPUS-LAB',
        latitude: 12.9722,
        longitude: 77.5951,
        radius_meters: 120,
        address: 'North Innovation Wing, Campus Road',
        is_primary: 0,
        is_active: 1,
      },
    ],
  };

  const students: StudentRecord[] = [
    {
      id: 1,
      user_id: 5,
      roll_number: 'CSE24A001',
      registration_number: 'REG-2024-0101',
      full_name: 'Aarav Patel',
      email: 'aarav.patel@studentams.edu',
      phone: '+91-98200-30001',
      department_id: 1,
      course_id: 1,
      semester_id: 1,
      section_id: 1,
      admission_year: 2024,
      date_of_birth: '2006-03-14',
      gender: 'MALE',
      address: '42 Residency Road, Bengaluru',
      guardian_name: 'Rajesh Patel',
      guardian_phone: '+91-98200-40001',
      status: 'ACTIVE',
      department_name: 'Computer Science & Engineering',
      department_code: 'CSE',
      course_name: 'B.Tech Computer Science & Engineering',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
    {
      id: 2,
      user_id: 6,
      roll_number: 'CSE24A002',
      registration_number: 'REG-2024-0102',
      full_name: 'Diya Nair',
      email: 'diya.nair@studentams.edu',
      phone: '+91-98200-30002',
      department_id: 1,
      course_id: 1,
      semester_id: 1,
      section_id: 1,
      admission_year: 2024,
      date_of_birth: '2006-07-22',
      gender: 'FEMALE',
      address: '18 Indiranagar 2nd Stage, Bengaluru',
      guardian_name: 'Lakshmi Nair',
      guardian_phone: '+91-98200-40002',
      status: 'ACTIVE',
      department_name: 'Computer Science & Engineering',
      department_code: 'CSE',
      course_name: 'B.Tech Computer Science & Engineering',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
    {
      id: 3,
      user_id: 7,
      roll_number: 'CSE24A003',
      registration_number: 'REG-2024-0103',
      full_name: 'Kabir Singh',
      email: 'kabir.singh@studentams.edu',
      phone: '+91-98200-30003',
      department_id: 1,
      course_id: 1,
      semester_id: 1,
      section_id: 1,
      admission_year: 2024,
      date_of_birth: '2005-11-09',
      gender: 'MALE',
      address: '91 Koramangala 4th Block, Bengaluru',
      guardian_name: 'Harpreet Singh',
      guardian_phone: '+91-98200-40003',
      status: 'ACTIVE',
      department_name: 'Computer Science & Engineering',
      department_code: 'CSE',
      course_name: 'B.Tech Computer Science & Engineering',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
    {
      id: 4,
      user_id: 8,
      roll_number: 'CSE24A004',
      registration_number: 'REG-2024-0104',
      full_name: 'Meera Joshi',
      email: 'meera.joshi@studentams.edu',
      phone: '+91-98200-30004',
      department_id: 1,
      course_id: 1,
      semester_id: 1,
      section_id: 1,
      admission_year: 2024,
      date_of_birth: '2006-01-30',
      gender: 'FEMALE',
      address: '7 Jayanagar 3rd Block, Bengaluru',
      guardian_name: 'Suresh Joshi',
      guardian_phone: '+91-98200-40004',
      status: 'ACTIVE',
      department_name: 'Computer Science & Engineering',
      department_code: 'CSE',
      course_name: 'B.Tech Computer Science & Engineering',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
  ];

  const faculty: FacultyRecord[] = [
    {
      id: 1,
      user_id: 2,
      employee_code: 'FAC-CSE-101',
      full_name: 'Prof. Priya Sharma',
      email: 'priya.sharma@studentams.edu',
      phone: '+91-98100-20001',
      department_id: 1,
      designation: 'Associate Professor',
      qualification: 'M.Tech, Ph.D.',
      specialization: 'Database Systems & Cloud Computing',
      joining_date: '2019-08-01',
      office_room: 'CS-F204',
      status: 'ACTIVE',
      department_name: 'Computer Science & Engineering',
      department_code: 'CSE',
      assignments: [
        {
          id: 1,
          faculty_id: 1,
          subject_id: 1,
          section_id: 1,
          academic_year: '2026-27',
          subject_code: 'CS501',
          subject_name: 'Database Management Systems',
          section_name: 'Section A',
          semester_name: 'Semester 5',
        },
        {
          id: 2,
          faculty_id: 1,
          subject_id: 4,
          section_id: 1,
          academic_year: '2026-27',
          subject_code: 'CS504L',
          subject_name: 'Full-Stack Web Engineering Lab',
          section_name: 'Section A',
          semester_name: 'Semester 5',
        },
      ],
    },
    {
      id: 2,
      user_id: 3,
      employee_code: 'FAC-CSE-102',
      full_name: 'Dr. Rohan Verma',
      email: 'rohan.verma@studentams.edu',
      phone: '+91-98100-20002',
      department_id: 1,
      designation: 'Professor & HOD',
      qualification: 'Ph.D. (IISc)',
      specialization: 'Algorithms & Distributed Systems',
      joining_date: '2015-06-15',
      office_room: 'CS-F101',
      status: 'ACTIVE',
      department_name: 'Computer Science & Engineering',
      department_code: 'CSE',
      assignments: [
        {
          id: 3,
          faculty_id: 2,
          subject_id: 2,
          section_id: 1,
          academic_year: '2026-27',
          subject_code: 'CS502',
          subject_name: 'Operating Systems',
          section_name: 'Section A',
          semester_name: 'Semester 5',
        },
        {
          id: 4,
          faculty_id: 2,
          subject_id: 3,
          section_id: 1,
          academic_year: '2026-27',
          subject_code: 'CS503',
          subject_name: 'Computer Networks',
          section_name: 'Section A',
          semester_name: 'Semester 5',
        },
      ],
    },
    {
      id: 3,
      user_id: 4,
      employee_code: 'FAC-ECE-101',
      full_name: 'Prof. Ananya Iyer',
      email: 'ananya.iyer@studentams.edu',
      phone: '+91-98100-20003',
      department_id: 2,
      designation: 'Assistant Professor',
      qualification: 'M.Tech',
      specialization: 'Embedded Systems & VLSI',
      joining_date: '2021-01-10',
      office_room: 'EC-F108',
      status: 'ACTIVE',
      department_name: 'Electronics & Communication',
      department_code: 'ECE',
      assignments: [
        {
          id: 5,
          faculty_id: 3,
          subject_id: 5,
          section_id: 3,
          academic_year: '2026-27',
          subject_code: 'EC501',
          subject_name: 'Microcontrollers & Embedded IoT',
          section_name: 'Section A',
          semester_name: 'Semester 5',
        },
      ],
    },
  ];

  const timetable: TimetableSlot[] = [
    {
      id: 1,
      department_id: 1,
      semester_id: 1,
      section_id: 1,
      subject_id: 1,
      faculty_id: 1,
      day_of_week: 'MONDAY',
      start_time: '09:00',
      end_time: '10:00',
      classroom: 'LH-301',
      is_published: 1,
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      subject_type: 'THEORY',
      faculty_name: 'Prof. Priya Sharma',
      department_code: 'CSE',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
    {
      id: 2,
      department_id: 1,
      semester_id: 1,
      section_id: 1,
      subject_id: 2,
      faculty_id: 2,
      day_of_week: 'MONDAY',
      start_time: '10:15',
      end_time: '11:15',
      classroom: 'LH-301',
      is_published: 1,
      subject_code: 'CS502',
      subject_name: 'Operating Systems',
      subject_type: 'THEORY',
      faculty_name: 'Dr. Rohan Verma',
      department_code: 'CSE',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
    {
      id: 3,
      department_id: 1,
      semester_id: 1,
      section_id: 1,
      subject_id: 3,
      faculty_id: 2,
      day_of_week: 'TUESDAY',
      start_time: '09:00',
      end_time: '10:00',
      classroom: 'LH-301',
      is_published: 1,
      subject_code: 'CS503',
      subject_name: 'Computer Networks',
      subject_type: 'THEORY',
      faculty_name: 'Dr. Rohan Verma',
      department_code: 'CSE',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
    {
      id: 4,
      department_id: 1,
      semester_id: 1,
      section_id: 1,
      subject_id: 4,
      faculty_id: 1,
      day_of_week: 'WEDNESDAY',
      start_time: '14:00',
      end_time: '16:00',
      classroom: 'CS-LAB-2',
      is_published: 1,
      subject_code: 'CS504L',
      subject_name: 'Full-Stack Web Engineering Lab',
      subject_type: 'LAB',
      faculty_name: 'Prof. Priya Sharma',
      department_code: 'CSE',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
    {
      id: 5,
      department_id: 1,
      semester_id: 1,
      section_id: 1,
      subject_id: 1,
      faculty_id: 1,
      day_of_week: 'THURSDAY',
      start_time: '11:30',
      end_time: '12:30',
      classroom: 'LH-301',
      is_published: 1,
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      subject_type: 'THEORY',
      faculty_name: 'Prof. Priya Sharma',
      department_code: 'CSE',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
    {
      id: 6,
      department_id: 1,
      semester_id: 1,
      section_id: 1,
      subject_id: 2,
      faculty_id: 2,
      day_of_week: 'FRIDAY',
      start_time: '09:00',
      end_time: '10:00',
      classroom: 'LH-301',
      is_published: 1,
      subject_code: 'CS502',
      subject_name: 'Operating Systems',
      subject_type: 'THEORY',
      faculty_name: 'Dr. Rohan Verma',
      department_code: 'CSE',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
    {
      id: 7,
      department_id: 1,
      semester_id: 1,
      section_id: 1,
      subject_id: 3,
      faculty_id: 2,
      day_of_week: 'SATURDAY',
      start_time: '10:15',
      end_time: '11:15',
      classroom: 'LH-301',
      is_published: 1,
      subject_code: 'CS503',
      subject_name: 'Computer Networks',
      subject_type: 'THEORY',
      faculty_name: 'Dr. Rohan Verma',
      department_code: 'CSE',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    },
  ];

  const attendanceSessions: AttendanceSession[] = [
    {
      id: 1,
      session_code: 'SES-CS501-01',
      department_id: 1,
      semester_id: 1,
      section_id: 1,
      subject_id: 1,
      faculty_id: 1,
      campus_location_id: 1,
      session_date: '2026-12-11',
      start_time: '09:00',
      duration_minutes: 20,
      expires_at: '2026-12-11T09:20:00Z',
      status: 'CLOSED',
      notes: 'Normalization & B+ Trees',
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      department_code: 'CSE',
      department_name: 'Computer Science & Engineering',
      semester_name: 'Semester 5',
      section_name: 'Section A',
      faculty_name: 'Prof. Priya Sharma',
      campus_name: 'Main Academic Campus - Block A',
      campus_latitude: 12.9715987,
      campus_longitude: 77.5945627,
      radius_meters: 100,
    },
    {
      id: 2,
      session_code: 'SES-CS502-01',
      department_id: 1,
      semester_id: 1,
      section_id: 1,
      subject_id: 2,
      faculty_id: 2,
      campus_location_id: 1,
      session_date: '2026-12-12',
      start_time: '10:15',
      duration_minutes: 20,
      expires_at: '2026-12-12T10:35:00Z',
      status: 'CLOSED',
      notes: 'CPU Scheduling Algorithms',
      subject_code: 'CS502',
      subject_name: 'Operating Systems',
      department_code: 'CSE',
      department_name: 'Computer Science & Engineering',
      semester_name: 'Semester 5',
      section_name: 'Section A',
      faculty_name: 'Dr. Rohan Verma',
      campus_name: 'Main Academic Campus - Block A',
      campus_latitude: 12.9715987,
      campus_longitude: 77.5945627,
      radius_meters: 100,
    },
    {
      id: 4,
      session_code: 'SES-CS501-LIVE',
      department_id: 1,
      semester_id: 1,
      section_id: 1,
      subject_id: 1,
      faculty_id: 1,
      campus_location_id: 1,
      session_date: todayStr,
      start_time: '09:00',
      duration_minutes: 60,
      expires_at: expiresAt,
      status: 'ACTIVE',
      notes: 'Transaction Management & ACID Properties',
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      department_code: 'CSE',
      department_name: 'Computer Science & Engineering',
      semester_name: 'Semester 5',
      section_name: 'Section A',
      faculty_name: 'Prof. Priya Sharma',
      campus_name: 'Main Academic Campus - Block A',
      campus_latitude: 12.9715987,
      campus_longitude: 77.5945627,
      radius_meters: 100,
    },
  ];

  const attendanceRecords: AttendanceRecord[] = [
    {
      id: 1,
      session_id: 1,
      student_id: 1,
      subject_id: 1,
      faculty_id: 1,
      attendance_date: '2026-12-11',
      check_in_time: '2026-12-11 09:03:12',
      latitude: 12.97164,
      longitude: 77.59459,
      accuracy_meters: 12.5,
      distance_meters: 5.45,
      location_status: 'VERIFIED',
      attendance_status: 'PRESENT',
      remarks: 'GPS verified check-in',
      roll_number: 'CSE24A001',
      student_name: 'Aarav Patel',
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      faculty_name: 'Prof. Priya Sharma',
      session_code: 'SES-CS501-01',
    },
    {
      id: 2,
      session_id: 1,
      student_id: 2,
      subject_id: 1,
      faculty_id: 1,
      attendance_date: '2026-12-11',
      check_in_time: '2026-12-11 09:04:05',
      latitude: 12.97171,
      longitude: 77.59461,
      accuracy_meters: 15,
      distance_meters: 13.38,
      location_status: 'VERIFIED',
      attendance_status: 'PRESENT',
      remarks: 'GPS verified check-in',
      roll_number: 'CSE24A002',
      student_name: 'Diya Nair',
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      faculty_name: 'Prof. Priya Sharma',
      session_code: 'SES-CS501-01',
    },
    {
      id: 3,
      session_id: 1,
      student_id: 3,
      subject_id: 1,
      faculty_id: 1,
      attendance_date: '2026-12-11',
      location_status: 'MANUAL',
      attendance_status: 'ABSENT',
      remarks: 'Marked absent after session closed',
      roll_number: 'CSE24A003',
      student_name: 'Kabir Singh',
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      faculty_name: 'Prof. Priya Sharma',
      session_code: 'SES-CS501-01',
    },
    {
      id: 4,
      session_id: 2,
      student_id: 1,
      subject_id: 2,
      faculty_id: 2,
      attendance_date: '2026-12-12',
      check_in_time: '2026-12-12 10:17:20',
      latitude: 12.97162,
      longitude: 77.59458,
      accuracy_meters: 10,
      distance_meters: 3.01,
      location_status: 'VERIFIED',
      attendance_status: 'PRESENT',
      remarks: 'GPS verified check-in',
      roll_number: 'CSE24A001',
      student_name: 'Aarav Patel',
      subject_code: 'CS502',
      subject_name: 'Operating Systems',
      faculty_name: 'Dr. Rohan Verma',
      session_code: 'SES-CS502-01',
    },
    {
      id: 5,
      session_id: 2,
      student_id: 3,
      subject_id: 2,
      faculty_id: 2,
      attendance_date: '2026-12-12',
      location_status: 'MANUAL',
      attendance_status: 'ABSENT',
      remarks: 'Absent',
      roll_number: 'CSE24A003',
      student_name: 'Kabir Singh',
      subject_code: 'CS502',
      subject_name: 'Operating Systems',
      faculty_name: 'Dr. Rohan Verma',
      session_code: 'SES-CS502-01',
    },
  ];

  const rejectedAttempts: RejectedLocationAttempt[] = [
    {
      id: 901,
      action: 'ATTENDANCE_LOCATION_REJECTED',
      session_id: 1,
      student_name: 'Kabir Singh',
      roll_number: 'CSE24A003',
      reason: 'Outside permitted campus radius (418.4m > 100m)',
      new_values_json: { distanceMeters: 418.4, allowedRadius: 100, locationStatus: 'OUT_OF_RANGE' },
      created_at: '2026-12-11T09:06:10Z',
    },
  ];

  const examinations: Examination[] = [
    {
      id: 1,
      name: 'Mid-Semester Assessment - Dec 2026',
      exam_type: 'MIDTERM',
      department_id: 1,
      semester_id: 1,
      academic_year: '2026-27',
      exam_date: '2026-11-10',
      max_internal_marks: 40,
      max_external_marks: 60,
      passing_marks: 40,
      status: 'PUBLISHED',
      grading_rules_json: DEFAULT_GRADING_RULES,
      published_at: '2026-11-25T14:00:00Z',
      department_code: 'CSE',
      department_name: 'Computer Science & Engineering',
      semester_name: 'Semester 5',
    },
    {
      id: 2,
      name: 'End-Semester Examination - Dec 2026',
      exam_type: 'FINAL',
      department_id: 1,
      semester_id: 1,
      academic_year: '2026-27',
      exam_date: '2026-12-22',
      max_internal_marks: 40,
      max_external_marks: 60,
      passing_marks: 40,
      status: 'MARKS_OPEN',
      grading_rules_json: DEFAULT_GRADING_RULES,
      department_code: 'CSE',
      department_name: 'Computer Science & Engineering',
      semester_name: 'Semester 5',
    },
  ];

  const marks: MarkRecord[] = [
    {
      id: 1,
      examination_id: 1,
      student_id: 1,
      subject_id: 1,
      faculty_id: 1,
      internal_marks: 36,
      external_marks: 52,
      total_marks: 88,
      max_marks: 100,
      percentage: 88,
      grade: 'A+',
      result_status: 'PASS',
      approval_status: 'PUBLISHED',
      remarks: 'Strong SQL optimization work',
      roll_number: 'CSE24A001',
      student_name: 'Aarav Patel',
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      credits: 4,
      examination_name: 'Mid-Semester Assessment - Dec 2026',
      exam_type: 'MIDTERM',
      exam_date: '2026-11-10',
      academic_year: '2026-27',
    },
    {
      id: 2,
      examination_id: 1,
      student_id: 1,
      subject_id: 2,
      faculty_id: 2,
      internal_marks: 34,
      external_marks: 49,
      total_marks: 83,
      max_marks: 100,
      percentage: 83,
      grade: 'A+',
      result_status: 'PASS',
      approval_status: 'PUBLISHED',
      remarks: 'Consistent performance',
      roll_number: 'CSE24A001',
      student_name: 'Aarav Patel',
      subject_code: 'CS502',
      subject_name: 'Operating Systems',
      credits: 4,
      examination_name: 'Mid-Semester Assessment - Dec 2026',
      exam_type: 'MIDTERM',
      exam_date: '2026-11-10',
      academic_year: '2026-27',
    },
    {
      id: 3,
      examination_id: 1,
      student_id: 1,
      subject_id: 3,
      faculty_id: 2,
      internal_marks: 31,
      external_marks: 45,
      total_marks: 76,
      max_marks: 100,
      percentage: 76,
      grade: 'A',
      result_status: 'PASS',
      approval_status: 'PUBLISHED',
      remarks: 'Good lab viva',
      roll_number: 'CSE24A001',
      student_name: 'Aarav Patel',
      subject_code: 'CS503',
      subject_name: 'Computer Networks',
      credits: 4,
      examination_name: 'Mid-Semester Assessment - Dec 2026',
      exam_type: 'MIDTERM',
      exam_date: '2026-11-10',
      academic_year: '2026-27',
    },
    {
      id: 4,
      examination_id: 1,
      student_id: 2,
      subject_id: 1,
      faculty_id: 1,
      internal_marks: 38,
      external_marks: 55,
      total_marks: 93,
      max_marks: 100,
      percentage: 93,
      grade: 'O',
      result_status: 'PASS',
      approval_status: 'PUBLISHED',
      remarks: 'Top scorer in section',
      roll_number: 'CSE24A002',
      student_name: 'Diya Nair',
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      credits: 4,
      examination_name: 'Mid-Semester Assessment - Dec 2026',
      exam_type: 'MIDTERM',
      exam_date: '2026-11-10',
      academic_year: '2026-27',
    },
    {
      id: 5,
      examination_id: 1,
      student_id: 3,
      subject_id: 1,
      faculty_id: 1,
      internal_marks: 18,
      external_marks: 19,
      total_marks: 37,
      max_marks: 100,
      percentage: 37,
      grade: 'F',
      result_status: 'FAIL',
      approval_status: 'PUBLISHED',
      remarks: 'Needs remedial tutorials',
      roll_number: 'CSE24A003',
      student_name: 'Kabir Singh',
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      credits: 4,
      examination_name: 'Mid-Semester Assessment - Dec 2026',
      exam_type: 'MIDTERM',
      exam_date: '2026-11-10',
      academic_year: '2026-27',
    },
    {
      id: 6,
      examination_id: 2,
      student_id: 1,
      subject_id: 1,
      faculty_id: 1,
      internal_marks: 37,
      external_marks: 50,
      total_marks: 87,
      max_marks: 100,
      percentage: 87,
      grade: 'A+',
      result_status: 'PASS',
      approval_status: 'SUBMITTED',
      remarks: 'Submitted for admin approval',
      roll_number: 'CSE24A001',
      student_name: 'Aarav Patel',
      subject_code: 'CS501',
      subject_name: 'Database Management Systems',
      credits: 4,
      examination_name: 'End-Semester Examination - Dec 2026',
      exam_type: 'FINAL',
      exam_date: '2026-12-22',
      academic_year: '2026-27',
    },
  ];

  const announcements: Announcement[] = [
    {
      id: 1,
      title: 'End-Semester Practical Exam Schedule Released',
      content:
        'Practical lab assessments for Semester 5 CSE will run from Dec 18 to Dec 21 in CS-LAB-1 and CS-LAB-2. Students must carry valid ID cards.',
      priority: 'IMPORTANT',
      target_role: 'ALL',
      department_id: 1,
      semester_id: 1,
      author_name: 'Dr. Arvind Mehta',
      department_name: 'Computer Science & Engineering',
      semester_name: 'Semester 5',
      is_pinned: 1,
      created_at: '2026-12-14T10:00:00Z',
    },
    {
      id: 2,
      title: 'Campus GPS Attendance Policy Reminder',
      content:
        'All students must enable high-accuracy GPS when checking into live lecture sessions inside the 100m campus geofence. Attendance below 75% requires HOD review.',
      priority: 'URGENT',
      target_role: 'STUDENT',
      author_name: 'Dr. Arvind Mehta',
      is_pinned: 1,
      created_at: '2026-12-13T08:30:00Z',
    },
    {
      id: 3,
      title: 'Faculty Marks Submission Deadline',
      content:
        'All faculty members are requested to submit End-Semester internal and external marks for approval by Dec 24, 5:00 PM.',
      priority: 'NORMAL',
      target_role: 'FACULTY',
      author_name: 'Dr. Arvind Mehta',
      is_pinned: 0,
      created_at: '2026-12-12T15:20:00Z',
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 1,
      user_id: 5,
      title: 'Mid-Semester Results Published',
      message: 'Your Mid-Semester Assessment - Dec 2026 results are now live in Marks & Results.',
      category: 'MARKS',
      is_read: 0,
      created_at: '2026-12-14T14:00:00Z',
    },
    {
      id: 2,
      user_id: 7,
      title: 'Low Attendance Warning (Below 75%)',
      message: 'Your attendance is below 75%. Please attend upcoming lectures to stay eligible for exams.',
      category: 'ATTENDANCE',
      is_read: 0,
      created_at: '2026-12-14T09:15:00Z',
    },
    {
      id: 3,
      user_id: 2,
      title: 'Live Attendance Session Active',
      message: 'Your CS501 attendance session SES-CS501-LIVE is currently open for Section A.',
      category: 'ATTENDANCE',
      is_read: 0,
      created_at: new Date().toISOString(),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 1,
      actor_user_id: 3,
      actor_name: 'Dr. Rohan Verma',
      actor_role: 'FACULTY',
      action: 'ATTENDANCE_CORRECTED',
      entity_type: 'attendance_records',
      entity_id: '9',
      old_values_json: { attendance_status: 'ABSENT' },
      new_values_json: { attendance_status: 'EXCUSED' },
      reason: 'Inter-college hackathon duty approved by HOD',
      created_at: '2026-12-14T11:30:00Z',
    },
    {
      id: 2,
      actor_user_id: 1,
      actor_name: 'Dr. Arvind Mehta',
      actor_role: 'ADMIN',
      action: 'EXAM_RESULTS_PUBLISHED',
      entity_type: 'examinations',
      entity_id: '1',
      old_values_json: { status: 'SUBMITTED' },
      new_values_json: { status: 'PUBLISHED' },
      reason: 'Verified and approved by examination cell',
      created_at: '2026-11-25T14:00:00Z',
    },
  ];

  return {
    users,
    catalog,
    students,
    faculty,
    timetable,
    attendanceSessions,
    attendanceRecords,
    rejectedAttempts,
    examinations,
    marks,
    announcements,
    notifications,
    auditLogs,
  };
}

export function loadDemoDb(): DemoDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoDb;
    }
  } catch {
    // ignore storage errors
  }
  const fresh = createInitialDb();
  saveDemoDb(fresh);
  return fresh;
}

export function saveDemoDb(db: DemoDb): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

export function resetDemoDb(): DemoDb {
  const fresh = createInitialDb();
  saveDemoDb(fresh);
  return fresh;
}

function nextId(items: { id: number }[]): number {
  return items.length ? Math.max(...items.map((i) => i.id)) + 1 : 1;
}

function addAudit(db: DemoDb, actor: AuthUser, action: string, entityType: string, entityId: string | number, reason?: string, oldVal?: unknown, newVal?: unknown) {
  db.auditLogs.unshift({
    id: nextId(db.auditLogs),
    actor_user_id: actor.id,
    actor_name: actor.fullName,
    actor_role: actor.role,
    action,
    entity_type: entityType,
    entity_id: String(entityId),
    old_values_json: oldVal,
    new_values_json: newVal,
    reason,
    created_at: new Date().toISOString(),
  });
}

export function computeDemoMarkOutcome(params: {
  internalMarks: number;
  externalMarks: number;
  maxInternalMarks: number;
  maxExternalMarks: number;
  passingMarks: number;
  isAbsent?: boolean;
  gradingRules?: GradingRule[];
}) {
  const maxMarks = params.maxInternalMarks + params.maxExternalMarks;
  if (params.isAbsent) {
    return {
      internal_marks: 0,
      external_marks: 0,
      total_marks: 0,
      max_marks: maxMarks,
      percentage: 0,
      grade: 'AB',
      result_status: 'ABSENT' as const,
    };
  }
  const internal = Math.max(0, Math.min(Number(params.internalMarks), params.maxInternalMarks));
  const external = Math.max(0, Math.min(Number(params.externalMarks), params.maxExternalMarks));
  const total = Math.round((internal + external) * 100) / 100;
  const percentage = maxMarks > 0 ? Math.round((total / maxMarks) * 10000) / 100 : 0;
  const rules = [...(params.gradingRules || DEFAULT_GRADING_RULES)].sort(
    (a, b) => b.minPercentage - a.minPercentage
  );
  const passed = total >= params.passingMarks;
  const matched = passed ? rules.find((r) => percentage >= r.minPercentage) : null;
  return {
    internal_marks: internal,
    external_marks: external,
    total_marks: total,
    max_marks: maxMarks,
    percentage,
    grade: passed ? matched?.grade || 'C' : 'F',
    result_status: passed ? ('PASS' as const) : ('FAIL' as const),
  };
}

export const demoStore = {
  login(email: string, password: string) {
    const db = loadDemoDb();
    const found = db.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.is_active === 1
    );
    if (!found || found.password !== password) {
      throw new Error('Invalid email or password.');
    }
    const { password: _p, is_active: _a, ...safeUser } = found;
    return { token: `demo-jwt-${found.id}`, user: safeUser };
  },

  register(payload: {
    fullName: string;
    email: string;
    password: string;
    rollNumber: string;
    phone?: string;
  }) {
    const db = loadDemoDb();
    const emailNorm = payload.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === emailNorm)) {
      throw new Error('An account with this email already exists.');
    }
    if (db.students.some((s) => s.roll_number.toLowerCase() === payload.rollNumber.trim().toLowerCase())) {
      throw new Error('This roll number is already registered.');
    }
    const userId = nextId(db.users);
    const studentId = nextId(db.students);
    const user: DemoUserRecord = {
      id: userId,
      email: emailNorm,
      password: payload.password,
      fullName: payload.fullName.trim(),
      role: 'STUDENT',
      phone: payload.phone || null,
      studentId,
      rollNumber: payload.rollNumber.trim(),
      departmentId: 1,
      courseId: 1,
      semesterId: 1,
      sectionId: 1,
      is_active: 1,
    };
    db.users.push(user);
    db.students.push({
      id: studentId,
      user_id: userId,
      roll_number: payload.rollNumber.trim(),
      full_name: payload.fullName.trim(),
      email: emailNorm,
      phone: payload.phone || null,
      department_id: 1,
      course_id: 1,
      semester_id: 1,
      section_id: 1,
      admission_year: new Date().getFullYear(),
      status: 'ACTIVE',
      department_name: 'Computer Science & Engineering',
      department_code: 'CSE',
      course_name: 'B.Tech Computer Science & Engineering',
      semester_name: 'Semester 5',
      section_name: 'Section A',
    });
    saveDemoDb(db);
    const { password: _p, is_active: _a, ...safeUser } = user;
    return { token: `demo-jwt-${userId}`, user: safeUser };
  },

  getCatalog() {
    return loadDemoDb().catalog;
  },

  getAdminDashboard() {
    const db = loadDemoDb();
    const activeStudents = db.students.filter((s) => s.status === 'ACTIVE');
    const activeFaculty = db.faculty.filter((f) => f.status === 'ACTIVE');
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayRecs = db.attendanceRecords.filter((r) => r.attendance_date === todayStr);
    const todayPresent = todayRecs.filter((r) => ['PRESENT', 'LATE', 'EXCUSED'].includes(r.attendance_status)).length;
    const todayPct = todayRecs.length > 0 ? Math.round((todayPresent / todayRecs.length) * 1000) / 10 : 91.5;

    return {
      stats: {
        totalStudents: activeStudents.length,
        totalFaculty: activeFaculty.length,
        totalDepartments: db.catalog.departments.length,
        totalCourses: db.catalog.courses.length,
        totalClasses: db.catalog.sections.length,
        todayAttendancePercentage: todayPct,
        totalExaminations: db.examinations.length,
        pendingActivities: db.marks.filter((m) => m.approval_status === 'SUBMITTED').length,
      },
      departmentStats: db.catalog.departments.map((d) => ({
        id: d.id,
        code: d.code,
        name: d.name,
        student_count: activeStudents.filter((s) => s.department_id === d.id).length,
      })),
      recentAudits: db.auditLogs.slice(0, 8),
    };
  },

  listStudents() {
    return loadDemoDb().students;
  },

  createStudent(actor: AuthUser, payload: any) {
    const db = loadDemoDb();
    const emailNorm = String(payload.email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === emailNorm)) {
      throw new Error('Email already exists.');
    }
    if (db.students.some((s) => s.roll_number === payload.rollNumber.trim())) {
      throw new Error('Roll number already exists.');
    }
    const userId = nextId(db.users);
    const studentId = nextId(db.students);
    const dept = db.catalog.departments.find((d) => d.id === Number(payload.departmentId));
    const course = db.catalog.courses.find((c) => c.id === Number(payload.courseId));
    const sem = db.catalog.semesters.find((s) => s.id === Number(payload.semesterId));
    const sec = db.catalog.sections.find((s) => s.id === Number(payload.sectionId));

    db.users.push({
      id: userId,
      email: emailNorm,
      password: payload.password || 'Password@123',
      fullName: payload.fullName.trim(),
      role: 'STUDENT',
      phone: payload.phone || null,
      studentId,
      rollNumber: payload.rollNumber.trim(),
      departmentId: Number(payload.departmentId),
      courseId: Number(payload.courseId),
      semesterId: Number(payload.semesterId),
      sectionId: Number(payload.sectionId),
      is_active: 1,
    });
    db.students.push({
      id: studentId,
      user_id: userId,
      roll_number: payload.rollNumber.trim(),
      registration_number: payload.registrationNumber || `REG-${Date.now().toString().slice(-6)}`,
      full_name: payload.fullName.trim(),
      email: emailNorm,
      phone: payload.phone || null,
      department_id: Number(payload.departmentId),
      course_id: Number(payload.courseId),
      semester_id: Number(payload.semesterId),
      section_id: Number(payload.sectionId),
      admission_year: Number(payload.admissionYear || 2026),
      gender: payload.gender || 'OTHER',
      address: payload.address || '',
      guardian_name: payload.guardianName || '',
      guardian_phone: payload.guardianPhone || '',
      status: 'ACTIVE',
      department_name: dept?.name,
      department_code: dept?.code,
      course_name: course?.name,
      semester_name: sem?.name,
      section_name: sec?.name,
    });
    addAudit(db, actor, 'STUDENT_CREATED', 'students', studentId);
    saveDemoDb(db);
    return { id: studentId };
  },

  updateStudent(actor: AuthUser, id: number, payload: any) {
    const db = loadDemoDb();
    const idx = db.students.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Student not found.');
    const cur = db.students[idx];
    const dept = db.catalog.departments.find((d) => d.id === Number(payload.departmentId ?? cur.department_id));
    const course = db.catalog.courses.find((c) => c.id === Number(payload.courseId ?? cur.course_id));
    const sem = db.catalog.semesters.find((s) => s.id === Number(payload.semesterId ?? cur.semester_id));
    const sec = db.catalog.sections.find((s) => s.id === Number(payload.sectionId ?? cur.section_id));

    db.students[idx] = {
      ...cur,
      full_name: payload.fullName ?? cur.full_name,
      email: payload.email ?? cur.email,
      phone: payload.phone ?? cur.phone,
      roll_number: payload.rollNumber ?? cur.roll_number,
      department_id: Number(payload.departmentId ?? cur.department_id),
      course_id: Number(payload.courseId ?? cur.course_id),
      semester_id: Number(payload.semesterId ?? cur.semester_id),
      section_id: Number(payload.sectionId ?? cur.section_id),
      status: payload.status ?? cur.status,
      department_name: dept?.name,
      department_code: dept?.code,
      course_name: course?.name,
      semester_name: sem?.name,
      section_name: sec?.name,
    };
    const uIdx = db.users.findIndex((u) => u.id === cur.user_id);
    if (uIdx !== -1) {
      db.users[uIdx].fullName = db.students[idx].full_name;
      db.users[uIdx].email = db.students[idx].email;
      db.users[uIdx].is_active = db.students[idx].status === 'INACTIVE' ? 0 : 1;
    }
    addAudit(db, actor, 'STUDENT_UPDATED', 'students', id);
    saveDemoDb(db);
  },

  deleteStudent(actor: AuthUser, id: number, permanent: boolean) {
    const db = loadDemoDb();
    const idx = db.students.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Student not found.');
    const st = db.students[idx];
    if (permanent) {
      db.students.splice(idx, 1);
      db.users = db.users.filter((u) => u.id !== st.user_id);
    } else {
      db.students[idx].status = 'INACTIVE';
      const u = db.users.find((u) => u.id === st.user_id);
      if (u) u.is_active = 0;
    }
    addAudit(db, actor, permanent ? 'STUDENT_DELETED' : 'STUDENT_DEACTIVATED', 'students', id);
    saveDemoDb(db);
  },

  bulkImportStudents(actor: AuthUser, rows: any[]) {
    let importedCount = 0;
    const errors: { row: number; error: string }[] = [];
    rows.forEach((r, idx) => {
      try {
        this.createStudent(actor, r);
        importedCount += 1;
      } catch (err: any) {
        errors.push({ row: idx + 1, error: err.message });
      }
    });
    return { importedCount, errors };
  },

  listFaculty() {
    return loadDemoDb().faculty;
  },

  createFaculty(actor: AuthUser, payload: any) {
    const db = loadDemoDb();
    const userId = nextId(db.users);
    const facultyId = nextId(db.faculty);
    const dept = db.catalog.departments.find((d) => d.id === Number(payload.departmentId));
    db.users.push({
      id: userId,
      email: payload.email.trim().toLowerCase(),
      password: payload.password || 'Password@123',
      fullName: payload.fullName.trim(),
      role: 'FACULTY',
      phone: payload.phone || null,
      facultyId,
      employeeCode: payload.employeeCode.trim(),
      departmentId: Number(payload.departmentId),
      is_active: 1,
    });
    db.faculty.push({
      id: facultyId,
      user_id: userId,
      employee_code: payload.employeeCode.trim(),
      full_name: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone || null,
      department_id: Number(payload.departmentId),
      designation: payload.designation || 'Assistant Professor',
      qualification: payload.qualification || '',
      specialization: payload.specialization || '',
      office_room: payload.officeRoom || '',
      status: 'ACTIVE',
      department_name: dept?.name,
      department_code: dept?.code,
      assignments: [],
    });
    addAudit(db, actor, 'FACULTY_CREATED', 'faculty', facultyId);
    saveDemoDb(db);
    return { id: facultyId };
  },

  assignFacultySubject(actor: AuthUser, facultyId: number, payload: { subjectId: number; sectionId: number; academicYear?: string }) {
    const db = loadDemoDb();
    const fac = db.faculty.find((f) => f.id === facultyId);
    const sub = db.catalog.subjects.find((s) => s.id === Number(payload.subjectId));
    const sec = db.catalog.sections.find((s) => s.id === Number(payload.sectionId));
    if (!fac || !sub || !sec) throw new Error('Faculty, subject, or section not found.');
    const exists = fac.assignments.some((a) => a.subject_id === sub.id && a.section_id === sec.id);
    if (!exists) {
      fac.assignments.push({
        id: Date.now(),
        faculty_id: facultyId,
        subject_id: sub.id,
        section_id: sec.id,
        academic_year: payload.academicYear || '2026-27',
        subject_code: sub.code,
        subject_name: sub.name,
        section_name: sec.name,
        semester_name: sec.semester_name || 'Semester 5',
      });
      addAudit(db, actor, 'FACULTY_SUBJECT_ASSIGNED', 'faculty_subjects', `${facultyId}-${sub.id}`);
      saveDemoDb(db);
    }
  },

  createDepartment(actor: AuthUser, payload: any) {
    const db = loadDemoDb();
    const id = nextId(db.catalog.departments);
    db.catalog.departments.push({
      id,
      code: payload.code.trim().toUpperCase(),
      name: payload.name.trim(),
      hod_name: payload.hodName || null,
      description: payload.description || null,
      is_active: 1,
    });
    addAudit(db, actor, 'DEPARTMENT_CREATED', 'departments', id);
    saveDemoDb(db);
  },

  createCourse(payload: any) {
    const db = loadDemoDb();
    const id = nextId(db.catalog.courses);
    const dept = db.catalog.departments.find((d) => d.id === Number(payload.departmentId));
    db.catalog.courses.push({
      id,
      department_id: Number(payload.departmentId),
      code: payload.code.trim().toUpperCase(),
      name: payload.name.trim(),
      degree_type: payload.degreeType || 'B.Tech',
      duration_semesters: Number(payload.durationSemesters || 8),
      department_name: dept?.name,
      department_code: dept?.code,
      is_active: 1,
    });
    saveDemoDb(db);
  },

  createSemester(payload: any) {
    const db = loadDemoDb();
    const id = nextId(db.catalog.semesters);
    const course = db.catalog.courses.find((c) => c.id === Number(payload.courseId));
    db.catalog.semesters.push({
      id,
      course_id: Number(payload.courseId),
      semester_number: Number(payload.semesterNumber),
      name: payload.name.trim(),
      academic_year: payload.academicYear.trim(),
      is_current: 1,
      course_name: course?.name,
      department_id: course?.department_id,
    });
    saveDemoDb(db);
  },

  createSection(payload: any) {
    const db = loadDemoDb();
    const id = nextId(db.catalog.sections);
    const sem = db.catalog.semesters.find((s) => s.id === Number(payload.semesterId));
    db.catalog.sections.push({
      id,
      semester_id: Number(payload.semesterId),
      name: payload.name.trim(),
      capacity: Number(payload.capacity || 60),
      room_number: payload.roomNumber || null,
      semester_name: sem?.name,
      semester_number: sem?.semester_number,
      course_id: sem?.course_id,
      department_id: sem?.department_id,
    });
    saveDemoDb(db);
  },

  createSubject(payload: any) {
    const db = loadDemoDb();
    const id = nextId(db.catalog.subjects);
    const dept = db.catalog.departments.find((d) => d.id === Number(payload.departmentId));
    const sem = db.catalog.semesters.find((s) => s.id === Number(payload.semesterId));
    const course = db.catalog.courses.find((c) => c.id === Number(payload.courseId));
    db.catalog.subjects.push({
      id,
      department_id: Number(payload.departmentId),
      course_id: Number(payload.courseId),
      semester_id: Number(payload.semesterId),
      code: payload.code.trim().toUpperCase(),
      name: payload.name.trim(),
      credits: Number(payload.credits || 4),
      subject_type: payload.subjectType || 'THEORY',
      max_internal_marks: Number(payload.maxInternalMarks || 40),
      max_external_marks: Number(payload.maxExternalMarks || 60),
      passing_marks: Number(payload.passingMarks || 40),
      department_code: dept?.code,
      department_name: dept?.name,
      course_name: course?.name,
      semester_name: sem?.name,
    });
    saveDemoDb(db);
  },

  updateCampusLocation(actor: AuthUser, payload: Partial<CampusLocation>) {
    const db = loadDemoDb();
    const idx = db.catalog.campusLocations.findIndex((c) => c.id === Number(payload.id));
    if (idx !== -1) {
      db.catalog.campusLocations[idx] = {
        ...db.catalog.campusLocations[idx],
        name: payload.name || db.catalog.campusLocations[idx].name,
        latitude: Number(payload.latitude ?? db.catalog.campusLocations[idx].latitude),
        longitude: Number(payload.longitude ?? db.catalog.campusLocations[idx].longitude),
        radius_meters: Number(payload.radius_meters ?? db.catalog.campusLocations[idx].radius_meters),
        address: payload.address ?? db.catalog.campusLocations[idx].address,
      };
      // Sync live session campus coordinates too
      db.attendanceSessions.forEach((s) => {
        if (s.campus_location_id === db.catalog.campusLocations[idx].id) {
          s.campus_latitude = db.catalog.campusLocations[idx].latitude;
          s.campus_longitude = db.catalog.campusLocations[idx].longitude;
          s.radius_meters = db.catalog.campusLocations[idx].radius_meters;
          s.campus_name = db.catalog.campusLocations[idx].name;
        }
      });
      addAudit(db, actor, 'CAMPUS_GEOFENCE_UPDATED', 'campus_locations', db.catalog.campusLocations[idx].id);
      saveDemoDb(db);
    }
  },

  listActiveSessions(user: AuthUser) {
    const db = loadDemoDb();
    const now = Date.now();
    db.attendanceSessions.forEach((s) => {
      if (s.status === 'ACTIVE' && new Date(s.expires_at).getTime() < now) {
        s.status = 'CLOSED';
      }
    });
    saveDemoDb(db);

    let list = [...db.attendanceSessions];
    if (user.role === 'STUDENT') {
      list = list
        .filter(
          (s) =>
            s.status === 'ACTIVE' &&
            s.department_id === user.departmentId &&
            s.semester_id === user.semesterId &&
            s.section_id === user.sectionId
        )
        .map((s) => ({
          ...s,
          myRecord:
            db.attendanceRecords.find((r) => r.session_id === s.id && r.student_id === user.studentId) || null,
        }));
    } else if (user.role === 'FACULTY') {
      list = list.filter((s) => s.faculty_id === user.facultyId);
    }
    return list;
  },

  createAttendanceSession(actor: AuthUser, payload: any) {
    const db = loadDemoDb();
    const facultyId = actor.role === 'FACULTY' ? actor.facultyId! : Number(payload.facultyId || 1);
    const fac = db.faculty.find((f) => f.id === facultyId);
    if (actor.role === 'FACULTY') {
      const assigned = fac?.assignments.some(
        (a) => a.subject_id === Number(payload.subjectId) && a.section_id === Number(payload.sectionId)
      );
      if (!assigned) {
        throw new Error('You are not assigned to teach this subject and section.');
      }
    }
    const sub = db.catalog.subjects.find((s) => s.id === Number(payload.subjectId));
    const dept = db.catalog.departments.find((d) => d.id === Number(payload.departmentId));
    const sem = db.catalog.semesters.find((s) => s.id === Number(payload.semesterId));
    const sec = db.catalog.sections.find((s) => s.id === Number(payload.sectionId));
    const campus = db.catalog.campusLocations.find((c) => c.id === Number(payload.campusLocationId || 1)) || db.catalog.campusLocations[0];
    const duration = Math.max(5, Math.min(180, Number(payload.durationMinutes || 15)));
    const id = nextId(db.attendanceSessions);
    const sessionCode = `SES-${sub?.code || 'CLS'}-${String(id).padStart(2, '0')}`;

    const session: AttendanceSession = {
      id,
      session_code: sessionCode,
      department_id: Number(payload.departmentId),
      semester_id: Number(payload.semesterId),
      section_id: Number(payload.sectionId),
      subject_id: Number(payload.subjectId),
      faculty_id: facultyId,
      campus_location_id: campus.id,
      session_date: payload.sessionDate,
      start_time: payload.startTime,
      duration_minutes: duration,
      expires_at: new Date(Date.now() + duration * 60000).toISOString(),
      status: 'ACTIVE',
      notes: payload.notes || null,
      subject_code: sub?.code,
      subject_name: sub?.name,
      department_code: dept?.code,
      department_name: dept?.name,
      semester_name: sem?.name,
      section_name: sec?.name,
      faculty_name: fac?.full_name || actor.fullName,
      campus_name: campus.name,
      campus_latitude: campus.latitude,
      campus_longitude: campus.longitude,
      radius_meters: campus.radius_meters,
    };
    db.attendanceSessions.unshift(session);
    addAudit(db, actor, 'ATTENDANCE_SESSION_STARTED', 'attendance_sessions', id);
    saveDemoDb(db);
    return session;
  },

  closeAttendanceSession(actor: AuthUser, sessionId: number, markRemainingAbsent = false) {
    const db = loadDemoDb();
    const session = db.attendanceSessions.find((s) => s.id === sessionId);
    if (!session) throw new Error('Session not found.');
    if (actor.role === 'FACULTY' && session.faculty_id !== actor.facultyId) {
      throw new Error('You can only close your own sessions.');
    }
    session.status = 'CLOSED';
    if (markRemainingAbsent) {
      const cohortStudents = db.students.filter(
        (st) =>
          st.department_id === session.department_id &&
          st.semester_id === session.semester_id &&
          st.section_id === session.section_id &&
          st.status === 'ACTIVE'
      );
      for (const st of cohortStudents) {
        const already = db.attendanceRecords.some((r) => r.session_id === sessionId && r.student_id === st.id);
        if (!already) {
          db.attendanceRecords.push({
            id: nextId(db.attendanceRecords),
            session_id: sessionId,
            student_id: st.id,
            subject_id: session.subject_id,
            faculty_id: session.faculty_id,
            attendance_date: session.session_date,
            location_status: 'MANUAL',
            attendance_status: 'ABSENT',
            remarks: 'Auto-marked absent when session closed',
            roll_number: st.roll_number,
            student_name: st.full_name,
            subject_code: session.subject_code,
            subject_name: session.subject_name,
            faculty_name: session.faculty_name,
            session_code: session.session_code,
          });
        }
      }
    }
    addAudit(db, actor, 'ATTENDANCE_SESSION_CLOSED', 'attendance_sessions', sessionId);
    saveDemoDb(db);
  },

  markStudentAttendance(
    actor: AuthUser,
    payload: { sessionId: number; latitude: number; longitude: number; accuracyMeters?: number; isMocked?: boolean }
  ) {
    if (actor.role !== 'STUDENT' || !actor.studentId) {
      throw new Error('Only authenticated students can submit GPS attendance.');
    }
    const db = loadDemoDb();
    const session = db.attendanceSessions.find((s) => s.id === Number(payload.sessionId));
    if (!session) throw new Error('Attendance session not found.');
    if (session.status !== 'ACTIVE' || new Date(session.expires_at).getTime() < Date.now()) {
      session.status = 'CLOSED';
      saveDemoDb(db);
      throw new Error('This attendance session has expired or been closed.');
    }
    if (db.attendanceRecords.some((r) => r.session_id === session.id && r.student_id === actor.studentId)) {
      throw new Error('Attendance has already been recorded for this session.');
    }

    const lat = Number(payload.latitude);
    const lon = Number(payload.longitude);
    const acc = payload.accuracyMeters;

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || (Math.abs(lat) < 0.0001 && Math.abs(lon) < 0.0001) || payload.isMocked || acc === 0) {
      db.rejectedAttempts.unshift({
        id: nextId(db.rejectedAttempts),
        action: 'ATTENDANCE_SPOOF_REJECTED',
        session_id: session.id,
        student_name: actor.fullName,
        roll_number: actor.rollNumber || undefined,
        reason: 'Mocked or invalid GPS coordinates rejected by anti-spoof guard.',
        new_values_json: { latitude: lat, longitude: lon, accuracyMeters: acc, locationStatus: 'SPOOF_SUSPECTED' },
        created_at: new Date().toISOString(),
      });
      saveDemoDb(db);
      throw new Error('Suspicious or mocked GPS location detected. Attendance rejected.');
    }

    const distanceMeters = calculateHaversineMeters(
      lat,
      lon,
      Number(session.campus_latitude),
      Number(session.campus_longitude)
    );
    const allowedRadius = Number(session.radius_meters || 100);

    if (distanceMeters > allowedRadius) {
      db.rejectedAttempts.unshift({
        id: nextId(db.rejectedAttempts),
        action: 'ATTENDANCE_LOCATION_REJECTED',
        session_id: session.id,
        student_name: actor.fullName,
        roll_number: actor.rollNumber || undefined,
        reason: `Outside permitted campus radius (${distanceMeters}m > ${allowedRadius}m)`,
        new_values_json: { distanceMeters, allowedRadius, locationStatus: 'OUT_OF_RANGE' },
        created_at: new Date().toISOString(),
      });
      saveDemoDb(db);
      throw new Error(
        `You are outside the permitted attendance location. Distance: ${distanceMeters}m (Allowed: ${allowedRadius}m).`
      );
    }

    const record: AttendanceRecord = {
      id: nextId(db.attendanceRecords),
      session_id: session.id,
      student_id: actor.studentId,
      subject_id: session.subject_id,
      faculty_id: session.faculty_id,
      attendance_date: session.session_date,
      check_in_time: new Date().toISOString().replace('T', ' ').slice(0, 19),
      latitude: lat,
      longitude: lon,
      accuracy_meters: acc ?? 12,
      distance_meters: distanceMeters,
      location_status: 'VERIFIED',
      attendance_status: 'PRESENT',
      remarks: 'You are inside the permitted campus area. GPS verified.',
      roll_number: actor.rollNumber || undefined,
      student_name: actor.fullName,
      subject_code: session.subject_code,
      subject_name: session.subject_name,
      faculty_name: session.faculty_name,
      session_code: session.session_code,
    };
    db.attendanceRecords.unshift(record);
    addAudit(db, actor, 'ATTENDANCE_GPS_VERIFIED', 'attendance_records', record.id);
    saveDemoDb(db);

    return {
      verified: true,
      distanceMeters,
      allowedRadiusMeters: allowedRadius,
      attendanceStatus: 'PRESENT',
      message: 'You are inside the permitted campus area. Attendance can be marked.',
    };
  },

  getStudentAttendance(studentId: number) {
    const db = loadDemoDb();
    const records = db.attendanceRecords.filter((r) => r.student_id === studentId);
    const map = new Map<number, SubjectAttendanceSummary>();
    for (const r of records) {
      if (!map.has(r.subject_id)) {
        map.set(r.subject_id, {
          subjectId: r.subject_id,
          subjectCode: r.subject_code || `SUB-${r.subject_id}`,
          subjectName: r.subject_name || 'Subject',
          totalClasses: 0,
          presentCount: 0,
          lateCount: 0,
          excusedCount: 0,
          absentCount: 0,
          attendedClasses: 0,
          percentage: 100,
        });
      }
      const s = map.get(r.subject_id)!;
      s.totalClasses += 1;
      if (r.attendance_status === 'PRESENT') s.presentCount += 1;
      else if (r.attendance_status === 'LATE') s.lateCount += 1;
      else if (r.attendance_status === 'EXCUSED') s.excusedCount += 1;
      else s.absentCount += 1;
      s.attendedClasses = s.presentCount + s.lateCount + s.excusedCount;
      s.percentage = Math.round((s.attendedClasses / s.totalClasses) * 1000) / 10;
    }
    const totalConducted = records.length;
    const totalPresent = records.filter((r) => ['PRESENT', 'LATE', 'EXCUSED'].includes(r.attendance_status)).length;
    const overallPercentage = totalConducted > 0 ? Math.round((totalPresent / totalConducted) * 1000) / 10 : 100;
    return {
      records,
      subjectSummary: [...map.values()],
      summary: {
        totalConducted,
        totalPresent,
        overallPercentage,
        lowAttendanceWarning: overallPercentage < 75,
      },
    };
  },

  correctAttendanceRecord(actor: AuthUser, recordId: number, attendanceStatus: AttendanceRecord['attendance_status'], reason: string) {
    const db = loadDemoDb();
    const rec = db.attendanceRecords.find((r) => r.id === recordId);
    if (!rec) throw new Error('Attendance record not found.');
    const prev = rec.attendance_status;
    rec.attendance_status = attendanceStatus;
    rec.remarks = reason;
    addAudit(db, actor, 'ATTENDANCE_CORRECTED', 'attendance_records', recordId, reason, { attendance_status: prev }, { attendance_status: attendanceStatus });
    const student = db.students.find((s) => s.id === rec.student_id);
    if (student) {
      db.notifications.unshift({
        id: nextId(db.notifications),
        user_id: student.user_id,
        title: 'Attendance Record Updated',
        message: `Your attendance on ${rec.attendance_date} was updated to ${attendanceStatus} (${reason}).`,
        category: 'ATTENDANCE',
        is_read: 0,
        created_at: new Date().toISOString(),
      });
    }
    saveDemoDb(db);
  },

  getAttendanceReports(actor: AuthUser) {
    const db = loadDemoDb();
    const records =
      actor.role === 'FACULTY'
        ? db.attendanceRecords.filter((r) => r.faculty_id === actor.facultyId)
        : db.attendanceRecords;
    return { records, rejectedAttempts: db.rejectedAttempts };
  },

  listExaminations() {
    return loadDemoDb().examinations;
  },

  createExamination(actor: AuthUser, payload: any) {
    const db = loadDemoDb();
    const dept = db.catalog.departments.find((d) => d.id === Number(payload.departmentId));
    const sem = db.catalog.semesters.find((s) => s.id === Number(payload.semesterId));
    const id = nextId(db.examinations);
    db.examinations.unshift({
      id,
      name: payload.name.trim(),
      exam_type: payload.examType || 'FINAL',
      department_id: Number(payload.departmentId),
      semester_id: Number(payload.semesterId),
      academic_year: payload.academicYear || '2026-27',
      exam_date: payload.examDate || null,
      max_internal_marks: Number(payload.maxInternalMarks || 40),
      max_external_marks: Number(payload.maxExternalMarks || 60),
      passing_marks: Number(payload.passingMarks || 40),
      status: 'MARKS_OPEN',
      grading_rules_json: payload.gradingRules || DEFAULT_GRADING_RULES,
      department_code: dept?.code,
      department_name: dept?.name,
      semester_name: sem?.name,
    });
    addAudit(db, actor, 'EXAMINATION_CREATED', 'examinations', id);
    saveDemoDb(db);
  },

  listMarks(actor: AuthUser) {
    const db = loadDemoDb();
    if (actor.role === 'FACULTY') {
      return db.marks.filter((m) => m.faculty_id === actor.facultyId);
    }
    return db.marks;
  },

  upsertMarks(actor: AuthUser, entries: any[], submitForApproval: boolean) {
    const db = loadDemoDb();
    for (const entry of entries) {
      const exam = db.examinations.find((e) => e.id === Number(entry.examinationId));
      const sub = db.catalog.subjects.find((s) => s.id === Number(entry.subjectId));
      const st = db.students.find((s) => s.id === Number(entry.studentId));
      if (!exam || !sub || !st) continue;
      if (actor.role === 'FACULTY' && exam.status === 'PUBLISHED') {
        throw new Error('Published exam marks cannot be edited by faculty.');
      }
      const outcome = computeDemoMarkOutcome({
        internalMarks: Number(entry.internalMarks || 0),
        externalMarks: Number(entry.externalMarks || 0),
        maxInternalMarks: exam.max_internal_marks,
        maxExternalMarks: exam.max_external_marks,
        passingMarks: exam.passing_marks,
        isAbsent: Boolean(entry.isAbsent),
        gradingRules: Array.isArray(exam.grading_rules_json) ? exam.grading_rules_json : DEFAULT_GRADING_RULES,
      });

      const existingIdx = db.marks.findIndex(
        (m) => m.examination_id === exam.id && m.student_id === st.id && m.subject_id === sub.id
      );
      const approvalStatus = submitForApproval ? 'SUBMITTED' : 'DRAFT';

      if (existingIdx !== -1) {
        db.marks[existingIdx] = {
          ...db.marks[existingIdx],
          ...outcome,
          approval_status: db.marks[existingIdx].approval_status === 'PUBLISHED' ? 'PUBLISHED' : approvalStatus,
          remarks: entry.remarks || db.marks[existingIdx].remarks,
        };
      } else {
        db.marks.push({
          id: nextId(db.marks),
          examination_id: exam.id,
          student_id: st.id,
          subject_id: sub.id,
          faculty_id: actor.facultyId || Number(entry.facultyId || 1),
          ...outcome,
          approval_status: approvalStatus,
          remarks: entry.remarks || '',
          roll_number: st.roll_number,
          student_name: st.full_name,
          subject_code: sub.code,
          subject_name: sub.name,
          credits: sub.credits,
          examination_name: exam.name,
          exam_type: exam.exam_type,
          exam_date: exam.exam_date || undefined,
          academic_year: exam.academic_year,
        });
      }
    }
    addAudit(db, actor, submitForApproval ? 'MARKS_SUBMITTED_FOR_APPROVAL' : 'MARKS_SAVED', 'marks', entries.length);
    saveDemoDb(db);
  },

  updateMarkById(actor: AuthUser, id: number, payload: { internalMarks: number; externalMarks: number; reason: string }) {
    const db = loadDemoDb();
    const mark = db.marks.find((m) => m.id === id);
    if (!mark) throw new Error('Mark record not found.');
    const exam = db.examinations.find((e) => e.id === mark.examination_id);
    const oldVal = { internal: mark.internal_marks, external: mark.external_marks, total: mark.total_marks };
    const outcome = computeDemoMarkOutcome({
      internalMarks: payload.internalMarks,
      externalMarks: payload.externalMarks,
      maxInternalMarks: exam?.max_internal_marks || 40,
      maxExternalMarks: exam?.max_external_marks || 60,
      passingMarks: exam?.passing_marks || 40,
    });
    Object.assign(mark, outcome);
    addAudit(db, actor, 'MARKS_EDITED', 'marks', id, payload.reason, oldVal, outcome);
    saveDemoDb(db);
  },

  publishExaminationResults(actor: AuthUser, examinationId: number) {
    const db = loadDemoDb();
    const exam = db.examinations.find((e) => e.id === examinationId);
    if (!exam) throw new Error('Examination not found.');
    exam.status = 'PUBLISHED';
    exam.published_at = new Date().toISOString();
    const affectedStudentIds = new Set<number>();
    db.marks.forEach((m) => {
      if (m.examination_id === examinationId) {
        m.approval_status = 'PUBLISHED';
        affectedStudentIds.add(m.student_id);
      }
    });
    for (const sid of affectedStudentIds) {
      const st = db.students.find((s) => s.id === sid);
      if (st) {
        db.notifications.unshift({
          id: nextId(db.notifications),
          user_id: st.user_id,
          title: `${exam.name} Results Published`,
          message: `Results for ${exam.name} are now published in Marks & Results.`,
          category: 'MARKS',
          is_read: 0,
          created_at: new Date().toISOString(),
        });
      }
    }
    addAudit(db, actor, 'EXAM_RESULTS_PUBLISHED', 'examinations', examinationId);
    saveDemoDb(db);
  },

  getStudentMarks(actor: AuthUser, studentId: number) {
    const db = loadDemoDb();
    return db.marks.filter(
      (m) => m.student_id === studentId && (actor.role !== 'STUDENT' || m.approval_status === 'PUBLISHED')
    );
  },

  listTimetable() {
    return loadDemoDb().timetable;
  },

  createTimetableEntry(actor: AuthUser, payload: any) {
    const db = loadDemoDb();
    const day = String(payload.dayOfWeek).toUpperCase();
    const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
      aStart < bEnd && aEnd > bStart;

    for (const slot of db.timetable) {
      if (slot.day_of_week !== day) continue;
      if (!overlaps(slot.start_time, slot.end_time, payload.startTime, payload.endTime)) continue;
      if (slot.classroom.toLowerCase() === payload.classroom.trim().toLowerCase()) {
        throw new Error(`Classroom ${payload.classroom} is already booked on ${day} during this time slot.`);
      }
      if (slot.faculty_id === Number(payload.facultyId)) {
        throw new Error(`Selected faculty already has a class scheduled on ${day} during this time slot.`);
      }
      if (slot.section_id === Number(payload.sectionId)) {
        throw new Error(`This class section already has a lecture scheduled on ${day} during this time slot.`);
      }
    }

    const sub = db.catalog.subjects.find((s) => s.id === Number(payload.subjectId));
    const fac = db.faculty.find((f) => f.id === Number(payload.facultyId));
    const dept = db.catalog.departments.find((d) => d.id === Number(payload.departmentId));
    const sem = db.catalog.semesters.find((s) => s.id === Number(payload.semesterId));
    const sec = db.catalog.sections.find((s) => s.id === Number(payload.sectionId));
    const id = nextId(db.timetable);

    db.timetable.push({
      id,
      department_id: Number(payload.departmentId),
      semester_id: Number(payload.semesterId),
      section_id: Number(payload.sectionId),
      subject_id: Number(payload.subjectId),
      faculty_id: Number(payload.facultyId),
      day_of_week: day as TimetableSlot['day_of_week'],
      start_time: payload.startTime,
      end_time: payload.endTime,
      classroom: payload.classroom.trim(),
      is_published: 1,
      subject_code: sub?.code,
      subject_name: sub?.name,
      subject_type: sub?.subject_type,
      faculty_name: fac?.full_name,
      department_code: dept?.code,
      semester_name: sem?.name,
      section_name: sec?.name,
    });
    addAudit(db, actor, 'TIMETABLE_SLOT_CREATED', 'timetable', id);
    saveDemoDb(db);
  },

  listAnnouncements(actor: AuthUser) {
    const db = loadDemoDb();
    return db.announcements.filter((a) => {
      if (actor.role === 'ADMIN') return true;
      if (a.target_role === 'ALL') return true;
      return a.target_role === actor.role;
    });
  },

  createAnnouncement(actor: AuthUser, payload: any) {
    const db = loadDemoDb();
    const id = nextId(db.announcements);
    const dept = payload.departmentId ? db.catalog.departments.find((d) => d.id === Number(payload.departmentId)) : null;
    const sem = payload.semesterId ? db.catalog.semesters.find((s) => s.id === Number(payload.semesterId)) : null;

    db.announcements.unshift({
      id,
      title: payload.title.trim(),
      content: payload.content.trim(),
      priority: payload.priority || 'NORMAL',
      target_role: payload.targetRole || 'ALL',
      department_id: payload.departmentId ? Number(payload.departmentId) : null,
      semester_id: payload.semesterId ? Number(payload.semesterId) : null,
      author_name: actor.fullName,
      department_name: dept?.name,
      semester_name: sem?.name,
      is_pinned: payload.isPinned ? 1 : 0,
      created_at: new Date().toISOString(),
    });

    db.users.forEach((u) => {
      if (u.id === actor.id) return;
      if (payload.targetRole === 'ALL' || payload.targetRole === u.role) {
        db.notifications.unshift({
          id: nextId(db.notifications),
          user_id: u.id,
          title: `Announcement: ${payload.title.trim()}`,
          message: payload.content.trim().slice(0, 160),
          category: 'ANNOUNCEMENT',
          is_read: 0,
          created_at: new Date().toISOString(),
        });
      }
    });

    addAudit(db, actor, 'ANNOUNCEMENT_PUBLISHED', 'announcements', id);
    saveDemoDb(db);
  },

  listNotifications(actor: AuthUser) {
    return loadDemoDb().notifications.filter((n) => n.user_id === actor.id);
  },

  markNotificationRead(actor: AuthUser, id: number | 'all') {
    const db = loadDemoDb();
    db.notifications.forEach((n) => {
      if (n.user_id === actor.id && (id === 'all' || n.id === id)) {
        n.is_read = 1;
      }
    });
    saveDemoDb(db);
  },

  listAuditLogs() {
    return loadDemoDb().auditLogs;
  },

  getAdminReports() {
    const db = loadDemoDb();
    const departmentDistribution = db.catalog.departments.map((d) => ({
      code: d.code,
      name: d.name,
      student_count: db.students.filter((s) => s.department_id === d.id && s.status === 'ACTIVE').length,
    }));
    const subjectAttendance = db.catalog.subjects.map((sub) => {
      const recs = db.attendanceRecords.filter((r) => r.subject_id === sub.id);
      const attended = recs.filter((r) => ['PRESENT', 'LATE', 'EXCUSED'].includes(r.attendance_status)).length;
      return { code: sub.code, name: sub.name, total_records: recs.length, attended_count: attended };
    });
    const examPerformance = db.catalog.subjects.map((sub) => {
      const mList = db.marks.filter((m) => m.subject_id === sub.id);
      const avg = mList.length ? Math.round((mList.reduce((acc, m) => acc + m.percentage, 0) / mList.length) * 10) / 10 : 0;
      const passCount = mList.filter((m) => m.result_status === 'PASS').length;
      return {
        examination_name: 'Combined Assessments',
        subject_code: sub.code,
        subject_name: sub.name,
        avg_percentage: avg,
        pass_count: passCount,
        total_students: mList.length,
      };
    });
    const facultyWorkload = db.faculty.map((f) => ({
      employee_code: f.employee_code,
      faculty_name: f.full_name,
      department_code: f.department_code || 'CSE',
      assigned_subjects: f.assignments.length,
      weekly_lectures: db.timetable.filter((t) => t.faculty_id === f.id).length,
    }));
    return { departmentDistribution, subjectAttendance, examPerformance, facultyWorkload };
  },
};
