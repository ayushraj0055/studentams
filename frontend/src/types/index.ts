export type UserRole = 'ADMIN' | 'FACULTY' | 'STUDENT';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string | null;
  studentId?: number | null;
  rollNumber?: string | null;
  facultyId?: number | null;
  employeeCode?: string | null;
  departmentId?: number | null;
  courseId?: number | null;
  semesterId?: number | null;
  sectionId?: number | null;
}

export interface Department {
  id: number;
  code: string;
  name: string;
  hod_name?: string | null;
  description?: string | null;
  is_active: number;
}

export interface Course {
  id: number;
  department_id: number;
  code: string;
  name: string;
  degree_type: string;
  duration_semesters: number;
  department_name?: string;
  department_code?: string;
  is_active: number;
}

export interface Semester {
  id: number;
  course_id: number;
  semester_number: number;
  name: string;
  academic_year: string;
  start_date?: string | null;
  end_date?: string | null;
  is_current: number;
  course_name?: string;
  department_id?: number;
}

export interface Section {
  id: number;
  semester_id: number;
  name: string;
  capacity: number;
  room_number?: string | null;
  semester_name?: string;
  semester_number?: number;
  course_id?: number;
  department_id?: number;
}

export interface Subject {
  id: number;
  department_id: number;
  course_id: number;
  semester_id: number;
  code: string;
  name: string;
  credits: number;
  subject_type: 'THEORY' | 'LAB' | 'ELECTIVE';
  max_internal_marks: number;
  max_external_marks: number;
  passing_marks: number;
  department_code?: string;
  department_name?: string;
  course_name?: string;
  semester_name?: string;
}

export interface StudentRecord {
  id: number;
  user_id: number;
  roll_number: string;
  registration_number?: string | null;
  full_name: string;
  email: string;
  phone?: string | null;
  department_id: number;
  course_id: number;
  semester_id: number;
  section_id: number;
  admission_year: number;
  date_of_birth?: string | null;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  address?: string | null;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'GRADUATED';
  department_name?: string;
  department_code?: string;
  course_name?: string;
  semester_name?: string;
  section_name?: string;
}

export interface FacultyAssignment {
  id: number;
  faculty_id: number;
  subject_id: number;
  section_id: number;
  academic_year: string;
  subject_code: string;
  subject_name: string;
  section_name: string;
  semester_name: string;
}

export interface FacultyRecord {
  id: number;
  user_id: number;
  employee_code: string;
  full_name: string;
  email: string;
  phone?: string | null;
  department_id: number;
  designation: string;
  qualification?: string | null;
  specialization?: string | null;
  joining_date?: string | null;
  office_room?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  department_name?: string;
  department_code?: string;
  assignments: FacultyAssignment[];
}

export interface CampusLocation {
  id: number;
  name: string;
  code: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  address?: string | null;
  is_primary: number;
  is_active: number;
}

export interface AttendanceRecord {
  id: number;
  session_id: number;
  student_id: number;
  subject_id: number;
  faculty_id: number;
  attendance_date: string;
  check_in_time?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy_meters?: number | null;
  distance_meters?: number | null;
  location_status: 'VERIFIED' | 'OUT_OF_RANGE' | 'SPOOF_SUSPECTED' | 'MANUAL';
  attendance_status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  remarks?: string | null;
  roll_number?: string;
  student_name?: string;
  subject_code?: string;
  subject_name?: string;
  faculty_name?: string;
  session_code?: string;
  start_time?: string;
}

export interface AttendanceSession {
  id: number;
  session_code: string;
  department_id: number;
  semester_id: number;
  section_id: number;
  subject_id: number;
  faculty_id: number;
  campus_location_id: number;
  session_date: string;
  start_time: string;
  duration_minutes: number;
  expires_at: string;
  status: 'ACTIVE' | 'CLOSED' | 'CANCELLED';
  notes?: string | null;
  subject_code?: string;
  subject_name?: string;
  department_code?: string;
  department_name?: string;
  semester_name?: string;
  section_name?: string;
  faculty_name?: string;
  campus_name?: string;
  campus_latitude?: number;
  campus_longitude?: number;
  radius_meters?: number;
  myRecord?: AttendanceRecord | null;
}

export interface RejectedLocationAttempt {
  id: number;
  action: string;
  session_id: string | number;
  student_name?: string;
  roll_number?: string;
  reason?: string;
  new_values_json?: any;
  created_at: string;
}

export interface SubjectAttendanceSummary {
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  totalClasses: number;
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  attendedClasses: number;
  percentage: number;
}

export interface GradingRule {
  grade: string;
  minPercentage: number;
  label?: string;
}

export interface Examination {
  id: number;
  name: string;
  exam_type: 'INTERNAL' | 'MIDTERM' | 'FINAL' | 'PRACTICAL';
  department_id: number;
  semester_id: number;
  academic_year: string;
  exam_date?: string | null;
  max_internal_marks: number;
  max_external_marks: number;
  passing_marks: number;
  status: 'DRAFT' | 'SCHEDULED' | 'MARKS_OPEN' | 'SUBMITTED' | 'PUBLISHED';
  grading_rules_json?: GradingRule[] | string;
  published_at?: string | null;
  department_code?: string;
  department_name?: string;
  semester_name?: string;
}

export interface MarkRecord {
  id: number;
  examination_id: number;
  student_id: number;
  subject_id: number;
  faculty_id: number;
  internal_marks: number;
  external_marks: number;
  total_marks: number;
  max_marks: number;
  percentage: number;
  grade: string;
  result_status: 'PASS' | 'FAIL' | 'ABSENT';
  approval_status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PUBLISHED';
  remarks?: string | null;
  roll_number?: string;
  student_name?: string;
  subject_code?: string;
  subject_name?: string;
  credits?: number;
  examination_name?: string;
  exam_type?: string;
  exam_date?: string;
  academic_year?: string;
}

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY';

export interface TimetableSlot {
  id: number;
  department_id: number;
  semester_id: number;
  section_id: number;
  subject_id: number;
  faculty_id: number;
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
  classroom: string;
  is_published: number;
  subject_code?: string;
  subject_name?: string;
  subject_type?: string;
  faculty_name?: string;
  department_code?: string;
  semester_name?: string;
  section_name?: string;
  office_room?: string;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT';
  target_role: 'ALL' | 'STUDENT' | 'FACULTY';
  department_id?: number | null;
  semester_id?: number | null;
  author_name?: string;
  department_name?: string;
  semester_name?: string;
  is_pinned: number;
  created_at: string;
}

export interface AppNotification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  category: 'ATTENDANCE' | 'MARKS' | 'TIMETABLE' | 'EXAM' | 'ANNOUNCEMENT' | 'SYSTEM';
  is_read: number;
  created_at: string;
}

export interface AuditLog {
  id: number;
  actor_user_id?: number | null;
  actor_name?: string | null;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  old_values_json?: any;
  new_values_json?: any;
  reason?: string | null;
  created_at: string;
}

export interface AcademicCatalog {
  departments: Department[];
  courses: Course[];
  semesters: Semester[];
  sections: Section[];
  subjects: Subject[];
  campusLocations: CampusLocation[];
}
