import type {
  AcademicCatalog,
  Announcement,
  AppNotification,
  AttendanceRecord,
  AttendanceSession,
  AuditLog,
  AuthUser,
  Examination,
  FacultyRecord,
  MarkRecord,
  RejectedLocationAttempt,
  StudentRecord,
  SubjectAttendanceSummary,
  TimetableSlot,
} from '../types';
import { demoStore, resetDemoDb } from './demoStore';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'student_ams_token';
const USER_KEY = 'student_ams_user';
const MODE_KEY = 'student_ams_mode';

export type ConnectionMode = 'LIVE_MYSQL' | 'DEMO_LOCAL';

function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function getConnectionMode(): ConnectionMode {
  return (localStorage.getItem(MODE_KEY) as ConnectionMode) || 'DEMO_LOCAL';
}

function setConnectionMode(mode: ConnectionMode) {
  localStorage.setItem(MODE_KEY, mode);
}

class ApiHttpError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function isBackendUnavailableError(err: unknown): boolean {
  if (err instanceof TypeError) return true;
  if (err instanceof ApiHttpError) {
    return err.status >= 500 || err.code === 'MYSQL_UNAVAILABLE';
  }
  return false;
}

async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiHttpError(res.status, data.error || `Request failed (${res.status})`, data.code);
  }
  return data as T;
}

/**
 * Checks whether the live Express + MySQL backend is reachable.
 * Returns true if connected, false if unreachable (activates Demo Mode).
 */
async function tryLive<T>(liveCall: () => Promise<T>, demoCall: () => T): Promise<T> {
  if (getConnectionMode() === 'DEMO_LOCAL') {
    return demoCall();
  }
  try {
    return await liveCall();
  } catch (err: unknown) {
    // Fall back to Demo Mode only on network or 5xx/MySQL-unconfigured failures, never on 401/403/400/409
    if (isBackendUnavailableError(err)) {
      setConnectionMode('DEMO_LOCAL');
      return demoCall();
    }
    throw err;
  }
}

export const apiClient = {
  async login(email: string, password: string): Promise<{ token: string; user: AuthUser; mode: ConnectionMode }> {
    try {
      const data = await requestJson<{ token: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setConnectionMode('LIVE_MYSQL');
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      return { ...data, mode: 'LIVE_MYSQL' };
    } catch (err: unknown) {
      if (isBackendUnavailableError(err)) {
        const demo = demoStore.login(email, password);
        setConnectionMode('DEMO_LOCAL');
        localStorage.setItem(TOKEN_KEY, demo.token);
        localStorage.setItem(USER_KEY, JSON.stringify(demo.user));
        return { ...demo, mode: 'DEMO_LOCAL' };
      }
      throw err;
    }
  },

  async register(payload: {
    fullName: string;
    email: string;
    password: string;
    rollNumber: string;
    phone?: string;
  }): Promise<{ token: string; user: AuthUser; mode: ConnectionMode }> {
    try {
      const data = await requestJson<{ token: string; user: AuthUser }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setConnectionMode('LIVE_MYSQL');
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      return { ...data, mode: 'LIVE_MYSQL' };
    } catch (err: unknown) {
      if (isBackendUnavailableError(err)) {
        const demo = demoStore.register(payload);
        setConnectionMode('DEMO_LOCAL');
        localStorage.setItem(TOKEN_KEY, demo.token);
        localStorage.setItem(USER_KEY, JSON.stringify(demo.user));
        return { ...demo, mode: 'DEMO_LOCAL' };
      }
      throw err;
    }
  },

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },

  resetDemoData() {
    resetDemoDb();
  },

  async getCatalog(): Promise<AcademicCatalog> {
    return tryLive(
      () => requestJson<AcademicCatalog>('/academic/catalog'),
      () => demoStore.getCatalog()
    );
  },

  async getAdminDashboard(): Promise<{ stats: any; departmentStats: any[]; recentAudits: AuditLog[] }> {
    return tryLive(
      () => requestJson('/admin/dashboard'),
      () => demoStore.getAdminDashboard()
    );
  },

  async listStudents(): Promise<StudentRecord[]> {
    return tryLive(
      async () => (await requestJson<{ students: StudentRecord[] }>('/students')).students,
      () => demoStore.listStudents()
    );
  },

  async createStudent(payload: any) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/students', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createStudent(actor, payload)
    );
  },

  async updateStudent(id: number, payload: any) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson(`/students/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
      () => demoStore.updateStudent(actor, id, payload)
    );
  },

  async deleteStudent(id: number, permanent = false) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson(`/students/${id}?permanent=${permanent}`, { method: 'DELETE' }),
      () => demoStore.deleteStudent(actor, id, permanent)
    );
  },

  async bulkImportStudents(students: any[]) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/students/import', { method: 'POST', body: JSON.stringify({ students }) }),
      () => demoStore.bulkImportStudents(actor, students)
    );
  },

  async listFaculty(): Promise<FacultyRecord[]> {
    return tryLive(
      async () => (await requestJson<{ faculty: FacultyRecord[] }>('/faculty')).faculty,
      () => demoStore.listFaculty()
    );
  },

  async createFaculty(payload: any) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/faculty', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createFaculty(actor, payload)
    );
  },

  async assignFacultySubject(facultyId: number, payload: { subjectId: number; sectionId: number }) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson(`/faculty/${facultyId}/assign`, { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.assignFacultySubject(actor, facultyId, payload)
    );
  },

  async createDepartment(payload: any) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/academic/departments', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createDepartment(actor, payload)
    );
  },

  async createCourse(payload: any) {
    return tryLive(
      () => requestJson('/academic/courses', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createCourse(payload)
    );
  },

  async createSemester(payload: any) {
    return tryLive(
      () => requestJson('/academic/semesters', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createSemester(payload)
    );
  },

  async createSection(payload: any) {
    return tryLive(
      () => requestJson('/academic/sections', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createSection(payload)
    );
  },

  async createSubject(payload: any) {
    return tryLive(
      () => requestJson('/academic/subjects', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createSubject(payload)
    );
  },

  async updateCampusLocation(payload: any) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/academic/campus-locations', { method: 'PUT', body: JSON.stringify(payload) }),
      () => demoStore.updateCampusLocation(actor, payload)
    );
  },

  async listActiveSessions(): Promise<AttendanceSession[]> {
    const actor = getStoredUser()!;
    return tryLive(
      async () => (await requestJson<{ sessions: AttendanceSession[] }>('/attendance/sessions/active')).sessions,
      () => demoStore.listActiveSessions(actor)
    );
  },

  async createAttendanceSession(payload: any) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/attendance/sessions', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createAttendanceSession(actor, payload)
    );
  },

  async closeAttendanceSession(sessionId: number, markRemainingAbsent = false) {
    const actor = getStoredUser()!;
    return tryLive(
      () =>
        requestJson(`/attendance/sessions/${sessionId}/close`, {
          method: 'POST',
          body: JSON.stringify({ markRemainingAbsent }),
        }),
      () => demoStore.closeAttendanceSession(actor, sessionId, markRemainingAbsent)
    );
  },

  async markStudentAttendance(payload: {
    sessionId: number;
    latitude: number;
    longitude: number;
    accuracyMeters?: number;
    isMocked?: boolean;
  }) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/attendance/mark', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.markStudentAttendance(actor, payload)
    );
  },

  async getStudentAttendance(studentId: number): Promise<{
    records: AttendanceRecord[];
    subjectSummary: SubjectAttendanceSummary[];
    summary: { totalConducted: number; totalPresent: number; overallPercentage: number; lowAttendanceWarning: boolean };
  }> {
    return tryLive(
      () => requestJson(`/attendance/student/${studentId}`),
      () => demoStore.getStudentAttendance(studentId)
    );
  },

  async correctAttendanceRecord(recordId: number, attendanceStatus: AttendanceRecord['attendance_status'], reason: string) {
    const actor = getStoredUser()!;
    return tryLive(
      () =>
        requestJson(`/attendance/records/${recordId}`, {
          method: 'PUT',
          body: JSON.stringify({ attendanceStatus, reason }),
        }),
      () => demoStore.correctAttendanceRecord(actor, recordId, attendanceStatus, reason)
    );
  },

  async getAttendanceReports(): Promise<{ records: AttendanceRecord[]; rejectedAttempts: RejectedLocationAttempt[] }> {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/attendance/reports'),
      () => demoStore.getAttendanceReports(actor)
    );
  },

  async listExaminations(): Promise<Examination[]> {
    return tryLive(
      async () => (await requestJson<{ examinations: Examination[] }>('/marks/examinations')).examinations,
      () => demoStore.listExaminations()
    );
  },

  async createExamination(payload: any) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/marks/examinations', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createExamination(actor, payload)
    );
  },

  async listMarks(): Promise<MarkRecord[]> {
    const actor = getStoredUser()!;
    return tryLive(
      async () => (await requestJson<{ marks: MarkRecord[] }>('/marks')).marks,
      () => demoStore.listMarks(actor)
    );
  },

  async upsertMarks(entries: any[], submitForApproval: boolean) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/marks', { method: 'POST', body: JSON.stringify({ entries, submitForApproval }) }),
      () => demoStore.upsertMarks(actor, entries, submitForApproval)
    );
  },

  async updateMarkById(id: number, payload: { internalMarks: number; externalMarks: number; reason: string }) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson(`/marks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
      () => demoStore.updateMarkById(actor, id, payload)
    );
  },

  async publishExaminationResults(examinationId: number) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/marks/publish', { method: 'POST', body: JSON.stringify({ examinationId }) }),
      () => demoStore.publishExaminationResults(actor, examinationId)
    );
  },

  async getStudentMarks(studentId: number): Promise<MarkRecord[]> {
    const actor = getStoredUser()!;
    return tryLive(
      async () => (await requestJson<{ marks: MarkRecord[] }>(`/marks/student/${studentId}`)).marks,
      () => demoStore.getStudentMarks(actor, studentId)
    );
  },

  async listTimetable(): Promise<TimetableSlot[]> {
    return tryLive(
      async () => (await requestJson<{ timetable: TimetableSlot[] }>('/timetable')).timetable,
      () => demoStore.listTimetable()
    );
  },

  async createTimetableEntry(payload: any) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/timetable', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createTimetableEntry(actor, payload)
    );
  },

  async listAnnouncements(): Promise<Announcement[]> {
    const actor = getStoredUser()!;
    return tryLive(
      async () => (await requestJson<{ announcements: Announcement[] }>('/admin/announcements')).announcements,
      () => demoStore.listAnnouncements(actor)
    );
  },

  async createAnnouncement(payload: any) {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson('/admin/announcements', { method: 'POST', body: JSON.stringify(payload) }),
      () => demoStore.createAnnouncement(actor, payload)
    );
  },

  async listNotifications(): Promise<AppNotification[]> {
    const actor = getStoredUser()!;
    return tryLive(
      async () => (await requestJson<{ notifications: AppNotification[] }>('/admin/notifications')).notifications,
      () => demoStore.listNotifications(actor)
    );
  },

  async markNotificationRead(id: number | 'all') {
    const actor = getStoredUser()!;
    return tryLive(
      () => requestJson(`/admin/notifications/${id}/read`, { method: 'PUT' }),
      () => demoStore.markNotificationRead(actor, id)
    );
  },

  async listAuditLogs(): Promise<AuditLog[]> {
    return tryLive(
      async () => (await requestJson<{ logs: AuditLog[] }>('/academic/audit-logs')).logs,
      () => demoStore.listAuditLogs()
    );
  },

  async getAdminReports() {
    return tryLive(
      () => requestJson<ReturnType<typeof demoStore.getAdminReports>>('/admin/reports'),
      () => demoStore.getAdminReports()
    );
  },
};
