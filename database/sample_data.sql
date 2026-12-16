-- ============================================================================
-- Student AMS (Student Academic Management System)
-- Sample Seed Data for student_ams_db
-- Demo Password for all seeded users: Password@123
-- ============================================================================

USE student_ams_db;

-- 1. Users (1 Admin, 3 Faculty, 6 Students)
INSERT INTO users (id, email, password_hash, full_name, role, phone, is_active) VALUES
(1, 'admin@studentams.edu', '$2a$10$CfM.4fYQ8zyLy2egfkfNKeG7DoGF1IA.UCULkhH5i26IEG2uNdmwK', 'Dr. Arvind Mehta', 'ADMIN', '+91-98100-10001', 1),
(2, 'priya.sharma@studentams.edu', '$2a$10$CfM.4fYQ8zyLy2egfkfNKeG7DoGF1IA.UCULkhH5i26IEG2uNdmwK', 'Prof. Priya Sharma', 'FACULTY', '+91-98100-20001', 1),
(3, 'rohan.verma@studentams.edu', '$2a$10$CfM.4fYQ8zyLy2egfkfNKeG7DoGF1IA.UCULkhH5i26IEG2uNdmwK', 'Dr. Rohan Verma', 'FACULTY', '+91-98100-20002', 1),
(4, 'ananya.iyer@studentams.edu', '$2a$10$CfM.4fYQ8zyLy2egfkfNKeG7DoGF1IA.UCULkhH5i26IEG2uNdmwK', 'Prof. Ananya Iyer', 'FACULTY', '+91-98100-20003', 1),
(5, 'aarav.patel@studentams.edu', '$2a$10$CfM.4fYQ8zyLy2egfkfNKeG7DoGF1IA.UCULkhH5i26IEG2uNdmwK', 'Aarav Patel', 'STUDENT', '+91-98200-30001', 1),
(6, 'diya.nair@studentams.edu', '$2a$10$CfM.4fYQ8zyLy2egfkfNKeG7DoGF1IA.UCULkhH5i26IEG2uNdmwK', 'Diya Nair', 'STUDENT', '+91-98200-30002', 1),
(7, 'kabir.singh@studentams.edu', '$2a$10$CfM.4fYQ8zyLy2egfkfNKeG7DoGF1IA.UCULkhH5i26IEG2uNdmwK', 'Kabir Singh', 'STUDENT', '+91-98200-30003', 1),
(8, 'meera.joshi@studentams.edu', '$2a$10$CfM.4fYQ8zyLy2egfkfNKeG7DoGF1IA.UCULkhH5i26IEG2uNdmwK', 'Meera Joshi', 'STUDENT', '+91-98200-30004', 1),
(9, 'vihaan.rao@studentams.edu', '$2a$10$CfM.4fYQ8zyLy2egfkfNKeG7DoGF1IA.UCULkhH5i26IEG2uNdmwK', 'Vihaan Rao', 'STUDENT', '+91-98200-30005', 1),
(10, 'sana.khan@studentams.edu', '$2a$10$CfM.4fYQ8zyLy2egfkfNKeG7DoGF1IA.UCULkhH5i26IEG2uNdmwK', 'Sana Khan', 'STUDENT', '+91-98200-30006', 1);

-- 2. Departments
INSERT INTO departments (id, code, name, hod_name, description, is_active) VALUES
(1, 'CSE', 'Computer Science & Engineering', 'Dr. Rohan Verma', 'Software Engineering, AI, Distributed Systems, and Core Computing', 1),
(2, 'ECE', 'Electronics & Communication', 'Dr. Sunita Kulkarni', 'VLSI Design, Signal Processing, and Embedded IoT Systems', 1),
(3, 'MECH', 'Mechanical Engineering', 'Dr. Vikram Desai', 'Thermodynamics, Robotics, and Precision Manufacturing', 1);

-- 3. Courses
INSERT INTO courses (id, department_id, code, name, degree_type, duration_semesters, is_active) VALUES
(1, 1, 'BTECH-CSE', 'B.Tech Computer Science & Engineering', 'B.Tech', 8, 1),
(2, 2, 'BTECH-ECE', 'B.Tech Electronics & Communication', 'B.Tech', 8, 1),
(3, 1, 'MTECH-AI', 'M.Tech Artificial Intelligence', 'M.Tech', 4, 1);

-- 4. Semesters
INSERT INTO semesters (id, course_id, semester_number, name, academic_year, start_date, end_date, is_current) VALUES
(1, 1, 5, 'Semester 5', '2026-27', '2026-07-15', '2026-12-20', 1),
(2, 1, 3, 'Semester 3', '2026-27', '2026-07-15', '2026-12-20', 1),
(3, 2, 5, 'Semester 5', '2026-27', '2026-07-15', '2026-12-20', 1);

-- 5. Sections
INSERT INTO sections (id, semester_id, name, capacity, room_number) VALUES
(1, 1, 'Section A', 60, 'LH-301'),
(2, 1, 'Section B', 60, 'LH-302'),
(3, 2, 'Section A', 60, 'LH-201'),
(4, 3, 'Section A', 50, 'EC-101');

-- 6. Students
INSERT INTO students (id, user_id, roll_number, registration_number, department_id, course_id, semester_id, section_id, admission_year, date_of_birth, gender, address, guardian_name, guardian_phone, status) VALUES
(1, 5, 'CSE24A001', 'REG-2024-0101', 1, 1, 1, 1, 2024, '2006-03-14', 'MALE', '42 Residency Road, Bengaluru', 'Rajesh Patel', '+91-98200-40001', 'ACTIVE'),
(2, 6, 'CSE24A002', 'REG-2024-0102', 1, 1, 1, 1, 2024, '2006-07-22', 'FEMALE', '18 Indiranagar 2nd Stage, Bengaluru', 'Lakshmi Nair', '+91-98200-40002', 'ACTIVE'),
(3, 7, 'CSE24A003', 'REG-2024-0103', 1, 1, 1, 1, 2024, '2005-11-09', 'MALE', '91 Koramangala 4th Block, Bengaluru', 'Harpreet Singh', '+91-98200-40003', 'ACTIVE'),
(4, 8, 'CSE24A004', 'REG-2024-0104', 1, 1, 1, 1, 2024, '2006-01-30', 'FEMALE', '7 Jayanagar 3rd Block, Bengaluru', 'Suresh Joshi', '+91-98200-40004', 'ACTIVE'),
(5, 9, 'CSE24B001', 'REG-2024-0201', 1, 1, 1, 2, 2024, '2006-05-18', 'MALE', '25 Malleswaram, Bengaluru', 'Prakash Rao', '+91-98200-40005', 'ACTIVE'),
(6, 10, 'ECE24A001', 'REG-2024-0301', 2, 2, 3, 4, 2024, '2006-09-12', 'FEMALE', '14 Whitefield Main Rd, Bengaluru', 'Imran Khan', '+91-98200-40006', 'ACTIVE');

-- 7. Faculty
INSERT INTO faculty (id, user_id, employee_code, department_id, designation, qualification, specialization, joining_date, office_room, status) VALUES
(1, 2, 'FAC-CSE-101', 1, 'Associate Professor', 'M.Tech, Ph.D.', 'Database Systems & Cloud Computing', '2019-08-01', 'CS-F204', 'ACTIVE'),
(2, 3, 'FAC-CSE-102', 1, 'Professor & HOD', 'Ph.D. (IISc)', 'Algorithms & Distributed Systems', '2015-06-15', 'CS-F101', 'ACTIVE'),
(3, 4, 'FAC-ECE-101', 2, 'Assistant Professor', 'M.Tech', 'Embedded Systems & VLSI', '2021-01-10', 'EC-F108', 'ACTIVE');

-- 8. Subjects
INSERT INTO subjects (id, department_id, course_id, semester_id, code, name, credits, subject_type, max_internal_marks, max_external_marks, passing_marks) VALUES
(1, 1, 1, 1, 'CS501', 'Database Management Systems', 4, 'THEORY', 40, 60, 40),
(2, 1, 1, 1, 'CS502', 'Operating Systems', 4, 'THEORY', 40, 60, 40),
(3, 1, 1, 1, 'CS503', 'Computer Networks', 4, 'THEORY', 40, 60, 40),
(4, 1, 1, 1, 'CS504L', 'Full-Stack Web Engineering Lab', 2, 'LAB', 50, 50, 40),
(5, 2, 2, 3, 'EC501', 'Microcontrollers & Embedded IoT', 4, 'THEORY', 40, 60, 40);

-- 9. Faculty Subjects Mapping
INSERT INTO faculty_subjects (id, faculty_id, subject_id, section_id, academic_year, is_primary) VALUES
(1, 1, 1, 1, '2026-27', 1),
(2, 1, 4, 1, '2026-27', 1),
(3, 2, 2, 1, '2026-27', 1),
(4, 2, 3, 1, '2026-27', 1),
(5, 1, 1, 2, '2026-27', 1),
(6, 3, 5, 4, '2026-27', 1);

-- 10. Campus Locations (GPS Geofence)
INSERT INTO campus_locations (id, name, code, latitude, longitude, radius_meters, address, is_primary, is_active) VALUES
(1, 'Main Academic Campus - Block A', 'CAMPUS-MAIN', 12.9715987, 77.5945627, 100, 'Central University Campus, Academic Block A', 1, 1),
(2, 'Engineering Innovation Lab Wing', 'CAMPUS-LAB', 12.9722000, 77.5951000, 120, 'North Innovation Wing, Campus Road', 0, 1);

-- 11. Timetable
INSERT INTO timetable (id, department_id, semester_id, section_id, subject_id, faculty_id, day_of_week, start_time, end_time, classroom, is_published) VALUES
(1, 1, 1, 1, 1, 1, 'MONDAY', '09:00:00', '10:00:00', 'LH-301', 1),
(2, 1, 1, 1, 2, 2, 'MONDAY', '10:15:00', '11:15:00', 'LH-301', 1),
(3, 1, 1, 1, 3, 2, 'TUESDAY', '09:00:00', '10:00:00', 'LH-301', 1),
(4, 1, 1, 1, 4, 1, 'WEDNESDAY', '14:00:00', '16:00:00', 'CS-LAB-2', 1),
(5, 1, 1, 1, 1, 1, 'THURSDAY', '11:30:00', '12:30:00', 'LH-301', 1),
(6, 1, 1, 1, 2, 2, 'FRIDAY', '09:00:00', '10:00:00', 'LH-301', 1),
(7, 1, 1, 1, 3, 2, 'SATURDAY', '10:15:00', '11:15:00', 'LH-301', 1),
(8, 2, 3, 4, 5, 3, 'MONDAY', '09:00:00', '10:00:00', 'EC-101', 1);

-- 12. Attendance Sessions
INSERT INTO attendance_sessions (id, session_code, department_id, semester_id, section_id, subject_id, faculty_id, campus_location_id, session_date, start_time, duration_minutes, expires_at, status, notes) VALUES
(1, 'SES-CS501-01', 1, 1, 1, 1, 1, 1, '2026-12-11', '09:00:00', 20, '2026-12-11 09:20:00', 'CLOSED', 'Normalization & B+ Trees'),
(2, 'SES-CS502-01', 1, 1, 1, 2, 2, 1, '2026-12-12', '10:15:00', 20, '2026-12-12 10:35:00', 'CLOSED', 'CPU Scheduling Algorithms'),
(3, 'SES-CS503-01', 1, 1, 1, 3, 2, 1, '2026-12-14', '09:00:00', 20, '2026-12-14 09:20:00', 'CLOSED', 'TCP Congestion Control'),
(4, 'SES-CS501-LIVE', 1, 1, 1, 1, 1, 1, CURDATE(), '09:00:00', 60, DATE_ADD(NOW(), INTERVAL 60 MINUTE), 'ACTIVE', 'Transaction Management & ACID');

-- 13. Attendance Records
INSERT INTO attendance_records (id, session_id, student_id, subject_id, faculty_id, attendance_date, check_in_time, latitude, longitude, accuracy_meters, distance_meters, location_status, attendance_status, remarks, marked_by_user_id) VALUES
(1, 1, 1, 1, 1, '2026-12-11', '2026-12-11 09:03:12', 12.9716400, 77.5945900, 12.5, 5.45, 'VERIFIED', 'PRESENT', 'GPS verified check-in', 5),
(2, 1, 2, 1, 1, '2026-12-11', '2026-12-11 09:04:05', 12.9717100, 77.5946100, 15.0, 13.38, 'VERIFIED', 'PRESENT', 'GPS verified check-in', 6),
(3, 1, 3, 1, 1, '2026-12-11', NULL, NULL, NULL, NULL, NULL, 'MANUAL', 'ABSENT', 'Marked absent by faculty after session closed', 2),
(4, 1, 4, 1, 1, '2026-12-11', '2026-12-11 09:12:44', 12.9718000, 77.5947000, 18.0, 26.88, 'VERIFIED', 'LATE', 'Checked in after 10 min grace window', 8),
(5, 2, 1, 2, 2, '2026-12-12', '2026-12-12 10:17:20', 12.9716200, 77.5945800, 10.0, 3.01, 'VERIFIED', 'PRESENT', 'GPS verified check-in', 5),
(6, 2, 2, 2, 2, '2026-12-12', '2026-12-12 10:18:10', 12.9716500, 77.5946000, 14.0, 7.00, 'VERIFIED', 'PRESENT', 'GPS verified check-in', 6),
(7, 2, 3, 2, 2, '2026-12-12', NULL, NULL, NULL, NULL, NULL, 'MANUAL', 'ABSENT', 'Absent', 3),
(8, 3, 1, 3, 2, '2026-12-14', '2026-12-14 09:02:51', 12.9716100, 77.5945500, 11.0, 1.87, 'VERIFIED', 'PRESENT', 'GPS verified check-in', 5),
(9, 3, 3, 3, 2, '2026-12-14', NULL, NULL, NULL, NULL, NULL, 'MANUAL', 'EXCUSED', 'Inter-college hackathon duty', 3);

-- 14. Examinations
INSERT INTO examinations (id, name, exam_type, department_id, semester_id, academic_year, exam_date, max_internal_marks, max_external_marks, passing_marks, status, grading_rules_json, published_at, created_by) VALUES
(1, 'Mid-Semester Assessment - Dec 2026', 'MIDTERM', 1, 1, '2026-27', '2026-11-10', 40, 60, 40, 'PUBLISHED', '[{"grade":"O","minPercentage":90},{"grade":"A+","minPercentage":80},{"grade":"A","minPercentage":70},{"grade":"B+","minPercentage":60},{"grade":"B","minPercentage":50},{"grade":"C","minPercentage":40},{"grade":"F","minPercentage":0}]', '2026-11-25 14:00:00', 1),
(2, 'End-Semester Examination - Dec 2026', 'FINAL', 1, 1, '2026-27', '2026-12-22', 40, 60, 40, 'MARKS_OPEN', '[{"grade":"O","minPercentage":90},{"grade":"A+","minPercentage":80},{"grade":"A","minPercentage":70},{"grade":"B+","minPercentage":60},{"grade":"B","minPercentage":50},{"grade":"C","minPercentage":40},{"grade":"F","minPercentage":0}]', NULL, 1);

-- 15. Marks
INSERT INTO marks (id, examination_id, student_id, subject_id, faculty_id, internal_marks, external_marks, total_marks, max_marks, percentage, grade, result_status, approval_status, remarks, entered_by, approved_by) VALUES
(1, 1, 1, 1, 1, 36.00, 52.00, 88.00, 100.00, 88.00, 'A+', 'PASS', 'PUBLISHED', 'Strong SQL optimization work', 2, 1),
(2, 1, 1, 2, 2, 34.00, 49.00, 83.00, 100.00, 83.00, 'A+', 'PASS', 'PUBLISHED', 'Consistent performance', 3, 1),
(3, 1, 1, 3, 2, 31.00, 45.00, 76.00, 100.00, 76.00, 'A', 'PASS', 'PUBLISHED', 'Good lab viva', 3, 1),
(4, 1, 2, 1, 1, 38.00, 55.00, 93.00, 100.00, 93.00, 'O', 'PASS', 'PUBLISHED', 'Top scorer in section', 2, 1),
(5, 1, 3, 1, 1, 18.00, 19.00, 37.00, 100.00, 37.00, 'F', 'FAIL', 'PUBLISHED', 'Needs remedial tutorials', 2, 1),
(6, 2, 1, 1, 1, 37.00, 50.00, 87.00, 100.00, 87.00, 'A+', 'PASS', 'SUBMITTED', 'Submitted for admin approval', 2, NULL),
(7, 2, 2, 1, 1, 39.00, 54.00, 93.00, 100.00, 93.00, 'O', 'PASS', 'SUBMITTED', 'Submitted for admin approval', 2, NULL);

-- 16. Announcements
INSERT INTO announcements (id, title, content, priority, target_role, department_id, semester_id, published_by, is_pinned) VALUES
(1, 'End-Semester Practical Exam Schedule Released', 'Practical lab assessments for Semester 5 CSE will run from Dec 18 to Dec 21 in CS-LAB-1 and CS-LAB-2. Students must carry valid ID cards.', 'IMPORTANT', 'ALL', 1, 1, 1, 1),
(2, 'Campus GPS Attendance Policy Reminder', 'All students must enable high-accuracy GPS when checking into live lecture sessions inside the 100m campus geofence. Attendance below 75% requires HOD review.', 'URGENT', 'STUDENT', NULL, NULL, 1, 1),
(3, 'Faculty Marks Submission Deadline', 'All faculty members are requested to submit End-Semester internal and external marks for approval by Dec 24, 5:00 PM.', 'NORMAL', 'FACULTY', NULL, NULL, 1, 0);

-- 17. Notifications
INSERT INTO notifications (id, user_id, title, message, category, reference_type, reference_id, is_read) VALUES
(1, 5, 'Mid-Semester Results Published', 'Your Mid-Semester Assessment - Dec 2026 results are now live in Marks & Results.', 'MARKS', 'examinations', 1, 0),
(2, 7, 'Low Attendance Warning (Below 75%)', 'Your attendance in Database Management Systems & Operating Systems is below 75%. Please attend upcoming lectures.', 'ATTENDANCE', 'students', 3, 0),
(3, 2, 'Live Attendance Session Active', 'Your CS501 attendance session SES-CS501-LIVE is currently open for Section A.', 'ATTENDANCE', 'attendance_sessions', 4, 0);

-- 18. Audit Logs
INSERT INTO audit_logs (id, actor_user_id, actor_role, action, entity_type, entity_id, old_values_json, new_values_json, reason, ip_address) VALUES
(1, 3, 'FACULTY', 'ATTENDANCE_CORRECTED', 'attendance_records', '9', '{"attendance_status":"ABSENT"}', '{"attendance_status":"EXCUSED"}', 'Inter-college hackathon duty approved by HOD', '127.0.0.1'),
(2, 1, 'ADMIN', 'EXAM_RESULTS_PUBLISHED', 'examinations', '1', '{"status":"SUBMITTED"}', '{"status":"PUBLISHED"}', 'Verified and approved by examination cell', '127.0.0.1');
