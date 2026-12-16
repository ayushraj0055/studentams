-- ============================================================================
-- Student AMS (Student Academic Management System)
-- MySQL 8.0+ Relational Database Schema
-- Database: student_ams_db
-- ============================================================================

CREATE DATABASE IF NOT EXISTS student_ams_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_ams_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS announcements;
DROP TABLE IF EXISTS marks;
DROP TABLE IF EXISTS examinations;
DROP TABLE IF EXISTS attendance_records;
DROP TABLE IF EXISTS attendance_sessions;
DROP TABLE IF EXISTS campus_locations;
DROP TABLE IF EXISTS timetable;
DROP TABLE IF EXISTS faculty_subjects;
DROP TABLE IF EXISTS subjects;
DROP TABLE IF EXISTS faculty;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS sections;
DROP TABLE IF EXISTS semesters;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. users
-- ----------------------------------------------------------------------------
CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role ENUM('ADMIN', 'FACULTY', 'STUDENT') NOT NULL,
  phone VARCHAR(25) NULL,
  avatar_url VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  INDEX idx_users_role_active (role, is_active)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. departments
-- ----------------------------------------------------------------------------
CREATE TABLE departments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  name VARCHAR(120) NOT NULL,
  hod_name VARCHAR(120) NULL,
  description TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_departments_code (code),
  UNIQUE KEY uq_departments_name (name)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. courses
-- ----------------------------------------------------------------------------
CREATE TABLE courses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department_id INT UNSIGNED NOT NULL,
  code VARCHAR(25) NOT NULL,
  name VARCHAR(150) NOT NULL,
  degree_type VARCHAR(50) NOT NULL DEFAULT 'B.Tech',
  duration_semesters TINYINT UNSIGNED NOT NULL DEFAULT 8,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_courses_code (code),
  INDEX idx_courses_department (department_id),
  CONSTRAINT fk_courses_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. semesters
-- ----------------------------------------------------------------------------
CREATE TABLE semesters (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id INT UNSIGNED NOT NULL,
  semester_number TINYINT UNSIGNED NOT NULL,
  name VARCHAR(80) NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  is_current TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_course_sem_year (course_id, semester_number, academic_year),
  INDEX idx_semesters_current (is_current),
  CONSTRAINT fk_semesters_course FOREIGN KEY (course_id)
    REFERENCES courses(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. sections
-- ----------------------------------------------------------------------------
CREATE TABLE sections (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  semester_id INT UNSIGNED NOT NULL,
  name VARCHAR(20) NOT NULL,
  capacity SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  room_number VARCHAR(40) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_semester_section (semester_id, name),
  CONSTRAINT fk_sections_semester FOREIGN KEY (semester_id)
    REFERENCES semesters(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. students
-- ----------------------------------------------------------------------------
CREATE TABLE students (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  roll_number VARCHAR(40) NOT NULL,
  registration_number VARCHAR(50) NULL,
  department_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  admission_year SMALLINT UNSIGNED NOT NULL,
  date_of_birth DATE NULL,
  gender ENUM('MALE', 'FEMALE', 'OTHER') NULL,
  address VARCHAR(255) NULL,
  guardian_name VARCHAR(120) NULL,
  guardian_phone VARCHAR(25) NULL,
  status ENUM('ACTIVE', 'INACTIVE', 'GRADUATED') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_students_user (user_id),
  UNIQUE KEY uq_students_roll (roll_number),
  INDEX idx_students_cohort (department_id, semester_id, section_id),
  INDEX idx_students_status (status),
  CONSTRAINT fk_students_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_students_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_students_course FOREIGN KEY (course_id)
    REFERENCES courses(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_students_semester FOREIGN KEY (semester_id)
    REFERENCES semesters(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_students_section FOREIGN KEY (section_id)
    REFERENCES sections(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. faculty
-- ----------------------------------------------------------------------------
CREATE TABLE faculty (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  employee_code VARCHAR(40) NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  designation VARCHAR(100) NOT NULL DEFAULT 'Assistant Professor',
  qualification VARCHAR(120) NULL,
  specialization VARCHAR(150) NULL,
  joining_date DATE NULL,
  office_room VARCHAR(40) NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_faculty_user (user_id),
  UNIQUE KEY uq_faculty_code (employee_code),
  INDEX idx_faculty_department (department_id),
  CONSTRAINT fk_faculty_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_faculty_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 8. subjects
-- ----------------------------------------------------------------------------
CREATE TABLE subjects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  code VARCHAR(25) NOT NULL,
  name VARCHAR(150) NOT NULL,
  credits TINYINT UNSIGNED NOT NULL DEFAULT 4,
  subject_type ENUM('THEORY', 'LAB', 'ELECTIVE') NOT NULL DEFAULT 'THEORY',
  max_internal_marks SMALLINT UNSIGNED NOT NULL DEFAULT 40,
  max_external_marks SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  passing_marks SMALLINT UNSIGNED NOT NULL DEFAULT 40,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_subjects_code (code),
  INDEX idx_subjects_dept_sem (department_id, semester_id),
  CONSTRAINT fk_subjects_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_subjects_course FOREIGN KEY (course_id)
    REFERENCES courses(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_subjects_semester FOREIGN KEY (semester_id)
    REFERENCES semesters(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 9. faculty_subjects
-- ----------------------------------------------------------------------------
CREATE TABLE faculty_subjects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  faculty_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_faculty_subject_section (faculty_id, subject_id, section_id, academic_year),
  INDEX idx_fs_subject_section (subject_id, section_id),
  CONSTRAINT fk_fs_faculty FOREIGN KEY (faculty_id)
    REFERENCES faculty(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_fs_subject FOREIGN KEY (subject_id)
    REFERENCES subjects(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_fs_section FOREIGN KEY (section_id)
    REFERENCES sections(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 10. timetable
-- ----------------------------------------------------------------------------
CREATE TABLE timetable (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  faculty_id INT UNSIGNED NOT NULL,
  day_of_week ENUM('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY') NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  classroom VARCHAR(50) NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tt_section_day (section_id, day_of_week, start_time),
  INDEX idx_tt_faculty_day (faculty_id, day_of_week, start_time),
  INDEX idx_tt_room_day (classroom, day_of_week, start_time),
  CONSTRAINT fk_tt_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_tt_semester FOREIGN KEY (semester_id)
    REFERENCES semesters(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_tt_section FOREIGN KEY (section_id)
    REFERENCES sections(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_tt_subject FOREIGN KEY (subject_id)
    REFERENCES subjects(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_tt_faculty FOREIGN KEY (faculty_id)
    REFERENCES faculty(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 11. campus_locations
-- ----------------------------------------------------------------------------
CREATE TABLE campus_locations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(30) NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  radius_meters INT UNSIGNED NOT NULL DEFAULT 100,
  address VARCHAR(255) NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_campus_code (code),
  INDEX idx_campus_active (is_active, is_primary)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 12. attendance_sessions
-- ----------------------------------------------------------------------------
CREATE TABLE attendance_sessions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_code VARCHAR(32) NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  faculty_id INT UNSIGNED NOT NULL,
  campus_location_id INT UNSIGNED NOT NULL,
  session_date DATE NOT NULL,
  start_time TIME NOT NULL,
  duration_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 15,
  expires_at DATETIME NOT NULL,
  status ENUM('ACTIVE', 'CLOSED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_session_code (session_code),
  INDEX idx_as_active (status, expires_at),
  INDEX idx_as_cohort_date (department_id, semester_id, section_id, session_date),
  INDEX idx_as_faculty (faculty_id, session_date),
  CONSTRAINT fk_as_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_as_semester FOREIGN KEY (semester_id)
    REFERENCES semesters(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_as_section FOREIGN KEY (section_id)
    REFERENCES sections(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_as_subject FOREIGN KEY (subject_id)
    REFERENCES subjects(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_as_faculty FOREIGN KEY (faculty_id)
    REFERENCES faculty(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_as_campus FOREIGN KEY (campus_location_id)
    REFERENCES campus_locations(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 13. attendance_records
-- ----------------------------------------------------------------------------
CREATE TABLE attendance_records (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  faculty_id INT UNSIGNED NOT NULL,
  attendance_date DATE NOT NULL,
  check_in_time DATETIME NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  accuracy_meters DECIMAL(8, 2) NULL,
  distance_meters DECIMAL(10, 2) NULL,
  location_status ENUM('VERIFIED', 'OUT_OF_RANGE', 'SPOOF_SUSPECTED', 'MANUAL') NOT NULL DEFAULT 'VERIFIED',
  attendance_status ENUM('PRESENT', 'ABSENT', 'LATE', 'EXCUSED') NOT NULL DEFAULT 'PRESENT',
  device_fingerprint VARCHAR(128) NULL,
  ip_address VARCHAR(64) NULL,
  remarks VARCHAR(255) NULL,
  marked_by_user_id INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_attendance_session_student (session_id, student_id),
  INDEX idx_ar_student_subject (student_id, subject_id),
  INDEX idx_ar_date_status (attendance_date, attendance_status),
  CONSTRAINT fk_ar_session FOREIGN KEY (session_id)
    REFERENCES attendance_sessions(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_ar_student FOREIGN KEY (student_id)
    REFERENCES students(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_ar_subject FOREIGN KEY (subject_id)
    REFERENCES subjects(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_ar_faculty FOREIGN KEY (faculty_id)
    REFERENCES faculty(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_ar_marked_by FOREIGN KEY (marked_by_user_id)
    REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 14. examinations
-- ----------------------------------------------------------------------------
CREATE TABLE examinations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  exam_type ENUM('INTERNAL', 'MIDTERM', 'FINAL', 'PRACTICAL') NOT NULL DEFAULT 'FINAL',
  department_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  exam_date DATE NULL,
  max_internal_marks SMALLINT UNSIGNED NOT NULL DEFAULT 40,
  max_external_marks SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  passing_marks SMALLINT UNSIGNED NOT NULL DEFAULT 40,
  status ENUM('DRAFT', 'SCHEDULED', 'MARKS_OPEN', 'SUBMITTED', 'PUBLISHED') NOT NULL DEFAULT 'MARKS_OPEN',
  grading_rules_json JSON NULL,
  published_at DATETIME NULL,
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_exam_dept_sem (department_id, semester_id),
  INDEX idx_exam_status (status),
  CONSTRAINT fk_exam_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_exam_semester FOREIGN KEY (semester_id)
    REFERENCES semesters(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_exam_created_by FOREIGN KEY (created_by)
    REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 15. marks
-- ----------------------------------------------------------------------------
CREATE TABLE marks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  examination_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  faculty_id INT UNSIGNED NOT NULL,
  internal_marks DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
  external_marks DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
  total_marks DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
  max_marks DECIMAL(6, 2) NOT NULL DEFAULT 100.00,
  percentage DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  grade VARCHAR(5) NOT NULL DEFAULT 'F',
  result_status ENUM('PASS', 'FAIL', 'ABSENT') NOT NULL DEFAULT 'FAIL',
  approval_status ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'PUBLISHED') NOT NULL DEFAULT 'DRAFT',
  remarks VARCHAR(255) NULL,
  entered_by INT UNSIGNED NULL,
  approved_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_marks_exam_student_subject (examination_id, student_id, subject_id),
  INDEX idx_marks_student (student_id, approval_status),
  INDEX idx_marks_subject_exam (subject_id, examination_id),
  CONSTRAINT fk_marks_exam FOREIGN KEY (examination_id)
    REFERENCES examinations(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_marks_student FOREIGN KEY (student_id)
    REFERENCES students(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_marks_subject FOREIGN KEY (subject_id)
    REFERENCES subjects(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_marks_faculty FOREIGN KEY (faculty_id)
    REFERENCES faculty(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_marks_entered_by FOREIGN KEY (entered_by)
    REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_marks_approved_by FOREIGN KEY (approved_by)
    REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 16. announcements
-- ----------------------------------------------------------------------------
CREATE TABLE announcements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  content TEXT NOT NULL,
  priority ENUM('NORMAL', 'IMPORTANT', 'URGENT') NOT NULL DEFAULT 'NORMAL',
  target_role ENUM('ALL', 'STUDENT', 'FACULTY') NOT NULL DEFAULT 'ALL',
  department_id INT UNSIGNED NULL,
  semester_id INT UNSIGNED NULL,
  published_by INT UNSIGNED NULL,
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  expires_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ann_target (target_role, department_id, semester_id),
  INDEX idx_ann_created (created_at),
  CONSTRAINT fk_ann_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_ann_semester FOREIGN KEY (semester_id)
    REFERENCES semesters(id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_ann_published_by FOREIGN KEY (published_by)
    REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 17. notifications
-- ----------------------------------------------------------------------------
CREATE TABLE notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  category ENUM('ATTENDANCE', 'MARKS', 'TIMETABLE', 'EXAM', 'ANNOUNCEMENT', 'SYSTEM') NOT NULL DEFAULT 'SYSTEM',
  reference_type VARCHAR(50) NULL,
  reference_id INT UNSIGNED NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_notif_user_read (user_id, is_read, created_at),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 18. audit_logs
-- ----------------------------------------------------------------------------
CREATE TABLE audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_user_id INT UNSIGNED NULL,
  actor_role ENUM('ADMIN', 'FACULTY', 'STUDENT', 'SYSTEM') NOT NULL DEFAULT 'SYSTEM',
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(60) NULL,
  old_values_json JSON NULL,
  new_values_json JSON NULL,
  reason VARCHAR(255) NULL,
  ip_address VARCHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_audit_entity (entity_type, entity_id),
  INDEX idx_audit_action_time (action, created_at),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id)
    REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;
