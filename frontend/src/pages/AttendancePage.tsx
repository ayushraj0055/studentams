import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  MapPin,
  Navigation,
  Play,
  ShieldAlert,
  StopCircle,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { calculateHaversineMeters } from '../services/demoStore';
import { exportToCsv } from '../services/exportUtils';
import { Badge } from '../components/Badge';
import { DonutGauge, HorizontalBarChart, VerticalBarChart } from '../components/Charts';
import { Modal } from '../components/Modal';
import { OpenStreetMapPreview } from '../components/OpenStreetMapPreview';
import type {
  AcademicCatalog,
  AttendanceRecord,
  AttendanceSession,
  RejectedLocationAttempt,
  SubjectAttendanceSummary,
} from '../types';

export const AttendancePage: React.FC = () => {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const geo = useGeolocation();

  const [catalog, setCatalog] = useState<AcademicCatalog | null>(null);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [rejectedAttempts, setRejectedAttempts] = useState<RejectedLocationAttempt[]>([]);
  const [subjectSummary, setSubjectSummary] = useState<SubjectAttendanceSummary[]>([]);
  const [summary, setSummary] = useState({
    totalConducted: 0,
    totalPresent: 0,
    overallPercentage: 100,
    lowAttendanceWarning: false,
  });

  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submittingGps, setSubmittingGps] = useState(false);

  // Faculty/Admin session creation modal
  const [createOpen, setCreateOpen] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    departmentId: '1',
    semesterId: '1',
    sectionId: '1',
    subjectId: '1',
    campusLocationId: '1',
    sessionDate: new Date().toISOString().slice(0, 10),
    startTime: '09:00',
    durationMinutes: '20',
    notes: '',
  });

  // Faculty/Admin correction modal
  const [correctTarget, setCorrectTarget] = useState<AttendanceRecord | null>(null);
  const [correctStatus, setCorrectStatus] = useState<AttendanceRecord['attendance_status']>('EXCUSED');
  const [correctReason, setCorrectReason] = useState('');

  const [facultyTab, setFacultyTab] = useState<'records' | 'rejected'>('records');

  const loadData = useCallback(async () => {
    const [cat, activeSess] = await Promise.all([
      apiClient.getCatalog(),
      apiClient.listActiveSessions(),
    ]);
    setCatalog(cat);
    setSessions(activeSess);
    if (activeSess.length > 0 && !selectedSessionId) {
      setSelectedSessionId(activeSess[0].id);
    }

    if (isStudent && user?.studentId) {
      const stData = await apiClient.getStudentAttendance(user.studentId);
      setRecords(stData.records);
      setSubjectSummary(stData.subjectSummary);
      setSummary(stData.summary);
    } else if (!isStudent) {
      const rep = await apiClient.getAttendanceReports();
      setRecords(rep.records);
      setRejectedAttempts(rep.rejectedAttempts);
    }
  }, [isStudent, user?.studentId, selectedSessionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) || sessions[0] || null,
    [sessions, selectedSessionId]
  );

  const liveDistanceMeters = useMemo(() => {
    if (!geo.reading || !selectedSession?.campus_latitude || !selectedSession?.campus_longitude) {
      return null;
    }
    return calculateHaversineMeters(
      geo.reading.latitude,
      geo.reading.longitude,
      Number(selectedSession.campus_latitude),
      Number(selectedSession.campus_longitude)
    );
  }, [geo.reading, selectedSession]);

  const withinRadius =
    liveDistanceMeters !== null && selectedSession?.radius_meters
      ? liveDistanceMeters <= Number(selectedSession.radius_meters)
      : null;

  const handleStudentGpsCheckIn = async () => {
    if (!selectedSession) return;
    setFeedback(null);
    setSubmittingGps(true);
    try {
      const reading = await geo.requestLocation();
      const res: any = await apiClient.markStudentAttendance({
        sessionId: selectedSession.id,
        latitude: reading.latitude,
        longitude: reading.longitude,
        accuracyMeters: reading.accuracyMeters,
      });
      setFeedback({ type: 'ok', text: res.message || 'Attendance marked successfully!' });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Failed to verify campus GPS location.' });
      await loadData();
    } finally {
      setSubmittingGps(false);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiClient.createAttendanceSession(sessionForm);
      setCreateOpen(false);
      setFeedback({ type: 'ok', text: 'Live GPS attendance session started for the selected class.' });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const handleCloseSession = async (sessionId: number, markAbsent: boolean) => {
    try {
      await apiClient.closeAttendanceSession(sessionId, markAbsent);
      setFeedback({
        type: 'ok',
        text: markAbsent
          ? 'Session closed and unmarked students recorded as ABSENT.'
          : 'Attendance session closed.',
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const handleCorrectAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctTarget) return;
    try {
      await apiClient.correctAttendanceRecord(correctTarget.id, correctStatus, correctReason);
      setCorrectTarget(null);
      setCorrectReason('');
      setFeedback({ type: 'ok', text: 'Attendance updated and recorded in audit logs.' });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const monthlyChartData = useMemo(() => {
    const map = new Map<string, { total: number; present: number }>();
    for (const r of records) {
      const month = r.attendance_date?.slice(0, 7) || '2026-12';
      if (!map.has(month)) map.set(month, { total: 0, present: 0 });
      const cur = map.get(month)!;
      cur.total += 1;
      if (['PRESENT', 'LATE', 'EXCUSED'].includes(r.attendance_status)) cur.present += 1;
    }
    return [...map.entries()].map(([month, v]) => ({
      label: month,
      value: v.total > 0 ? Math.round((v.present / v.total) * 100) : 100,
    }));
  }, [records]);

  const statusBadge = (status: AttendanceRecord['attendance_status']) => {
    if (status === 'PRESENT') return <Badge variant="green">Present</Badge>;
    if (status === 'LATE') return <Badge variant="amber">Late</Badge>;
    if (status === 'EXCUSED') return <Badge variant="blue">Excused</Badge>;
    return <Badge variant="red">Absent</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            GPS Location-Based Attendance
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isStudent
              ? 'Verify your campus presence via browser GPS within the permitted radius and track attendance analytics.'
              : 'Launch timed geofenced sessions, inspect verified/rejected GPS attempts, and manage class records.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'attendance_report.csv',
                records.map((r) => ({
                  Date: r.attendance_date,
                  Session: r.session_code,
                  RollNumber: r.roll_number || user?.rollNumber || '',
                  Student: r.student_name || user?.fullName || '',
                  Subject: `${r.subject_code} - ${r.subject_name}`,
                  CheckInTime: r.check_in_time || '',
                  DistanceMeters: r.distance_meters ?? '',
                  LocationStatus: r.location_status,
                  AttendanceStatus: r.attendance_status,
                }))
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-4 h-4" /> Export Report
          </button>

          {!isStudent && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white text-xs font-bold shadow-xs hover:opacity-95"
            >
              <Play className="w-4 h-4" /> Start Attendance Session
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-[#16A34A]'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* STUDENT GPS CHECK-IN & ANALYTICS */}
      {isStudent && (
        <>
          {summary.lowAttendanceWarning && (
            <div className="px-4 py-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-[#DC2626]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div className="text-xs">
                <p className="font-bold">Low Attendance Warning (Below 75%)</p>
                <p>
                  Your current overall attendance is {summary.overallPercentage}%. Maintain at least 75% to remain eligible for semester examinations.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Session Check-In Card */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#2563EB]" />
                  <h2 className="text-base font-bold text-[#0F172A]">Active Class Attendance Sessions</h2>
                </div>
                <Badge variant="blue">{sessions.length} Active</Badge>
              </div>

              {sessions.length === 0 ? (
                <div className="py-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                  <Clock className="w-7 h-7 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No active attendance sessions right now</p>
                  <p className="text-xs text-slate-500 mt-1">
                    When your faculty opens a live class session, it will appear here for GPS check-in.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {sessions.map((s) => {
                      const active = selectedSession?.id === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedSessionId(s.id)}
                          className={`text-left p-4 rounded-xl border transition-all ${
                            active
                              ? 'border-[#2563EB] bg-blue-50/40 ring-2 ring-[#2563EB]/15'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono font-bold text-[#2563EB]">{s.subject_code}</span>
                            {s.myRecord ? (
                              <Badge variant="green">Marked: {s.myRecord.attendance_status}</Badge>
                            ) : (
                              <Badge variant="amber">Open Now</Badge>
                            )}
                          </div>
                          <p className="text-sm font-bold text-[#0F172A] mt-1">{s.subject_name}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            {s.faculty_name} • Radius {s.radius_meters}m
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {selectedSession && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-[#0F172A]">
                            Selected: {selectedSession.subject_code} — {selectedSession.subject_name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Geofence: {selectedSession.campus_name} ({selectedSession.radius_meters}m radius)
                          </p>
                        </div>

                        {selectedSession.myRecord ? (
                          <Badge variant="green">
                            Checked in ({selectedSession.myRecord.distance_meters}m from campus)
                          </Badge>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => geo.requestLocation().catch(() => undefined)}
                              disabled={geo.loading}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100"
                            >
                              <Navigation className="w-3.5 h-3.5" />
                              {geo.loading ? 'Locating...' : 'Verify My GPS'}
                            </button>
                            <button
                              type="button"
                              onClick={handleStudentGpsCheckIn}
                              disabled={submittingGps || geo.loading}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-60"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {submittingGps ? 'Submitting...' : 'Mark Attendance'}
                            </button>
                          </div>
                        )}
                      </div>

                      {geo.error && (
                        <p className="text-xs font-semibold text-[#DC2626]">{geo.error}</p>
                      )}

                      {liveDistanceMeters !== null && (
                        <div
                          className={`p-3 rounded-xl border text-xs font-semibold ${
                            withinRadius
                              ? 'bg-emerald-50 border-emerald-200 text-[#16A34A]'
                              : 'bg-red-50 border-red-200 text-[#DC2626]'
                          }`}
                        >
                          {withinRadius
                            ? `You are inside the permitted campus area (${liveDistanceMeters}m away, limit ${selectedSession.radius_meters}m). Attendance can be marked.`
                            : `You are outside the permitted attendance location (${liveDistanceMeters}m away, limit ${selectedSession.radius_meters}m).`}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Overall Attendance Gauge & Map */}
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                <DonutGauge
                  percentage={summary.overallPercentage}
                  label="Overall Attendance"
                  sublabel={`${summary.totalPresent} of ${summary.totalConducted} conducted classes`}
                />
              </div>

              {selectedSession?.campus_latitude && selectedSession?.campus_longitude && (
                <OpenStreetMapPreview
                  latitude={Number(selectedSession.campus_latitude)}
                  longitude={Number(selectedSession.campus_longitude)}
                  radiusMeters={Number(selectedSession.radius_meters || 100)}
                  campusName={selectedSession.campus_name || 'Campus'}
                  studentLat={geo.reading?.latitude}
                  studentLon={geo.reading?.longitude}
                />
              )}
            </div>
          </div>

          {/* Student Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HorizontalBarChart
              title="Subject-wise Attendance (%)"
              data={subjectSummary.map((s) => ({
                label: `${s.subjectCode} — ${s.subjectName}`,
                value: s.percentage,
                helper: `${s.attendedClasses}/${s.totalClasses}`,
              }))}
              thresholdWarn={75}
            />
            <VerticalBarChart title="Monthly Attendance (%)" data={monthlyChartData} suffix="%" />
          </div>
        </>
      )}

      {/* FACULTY / ADMIN SESSIONS LIST */}
      {!isStudent && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0F172A]">Attendance Sessions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sessions.map((s) => (
              <div key={s.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#2563EB]">{s.session_code}</span>
                    <Badge variant={s.status === 'ACTIVE' ? 'green' : 'slate'}>{s.status}</Badge>
                  </div>
                  <p className="text-sm font-bold text-[#0F172A] mt-1">
                    {s.subject_code} — {s.subject_name}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {s.department_code} • {s.semester_name} • {s.section_name}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {s.session_date} at {s.start_time} ({s.duration_minutes}m) • Radius {s.radius_meters}m
                  </p>
                </div>

                {s.status === 'ACTIVE' && (
                  <div className="flex gap-2 pt-2 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => handleCloseSession(s.id, false)}
                      className="flex-1 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCloseSession(s.id, true)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#DC2626] text-white text-[11px] font-bold hover:bg-red-700"
                    >
                      <StopCircle className="w-3 h-3" /> Close & Mark Absent
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RECORDS & REJECTED LOCATION ATTEMPTS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#0F172A]">
            {isStudent ? 'Attendance History' : 'Attendance & Location Verification Log'}
          </h2>
          {!isStudent && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFacultyTab('records')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  facultyTab === 'records' ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Verified & Marked ({records.length})
              </button>
              <button
                type="button"
                onClick={() => setFacultyTab('rejected')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  facultyTab === 'rejected' ? 'bg-[#DC2626] text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Rejected GPS Attempts ({rejectedAttempts.length})
              </button>
            </div>
          )}
        </div>

        {(isStudent || facultyTab === 'records') ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  {!isStudent && <th className="py-3 px-4">Student</th>}
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Check-in Time</th>
                  <th className="py-3 px-4">Distance & GPS</th>
                  <th className="py-3 px-4">Status</th>
                  {!isStudent && <th className="py-3 px-4 text-right">Audit Correction</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-xs font-medium">{r.attendance_date}</td>
                    {!isStudent && (
                      <td className="py-3 px-4">
                        <p className="text-xs font-bold text-[#0F172A]">{r.student_name}</p>
                        <p className="text-[11px] font-mono text-slate-500">{r.roll_number}</p>
                      </td>
                    )}
                    <td className="py-3 px-4 text-xs">
                      <span className="font-bold">{r.subject_code}</span> — {r.subject_name}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">{r.check_in_time || '—'}</td>
                    <td className="py-3 px-4 text-xs">
                      {r.distance_meters !== null && r.distance_meters !== undefined
                        ? `${r.distance_meters}m (${r.location_status})`
                        : r.location_status}
                    </td>
                    <td className="py-3 px-4">{statusBadge(r.attendance_status)}</td>
                    {!isStudent && (
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setCorrectTarget(r);
                            setCorrectStatus(r.attendance_status);
                            setCorrectReason('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-100"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Alert Type</th>
                  <th className="py-3 px-4">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rejectedAttempts.map((att) => (
                  <tr key={att.id}>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {new Date(att.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-xs font-bold">
                      {att.student_name || 'Student'} ({att.roll_number || '—'})
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="red">
                        <ShieldAlert className="w-3 h-3" /> {att.action}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{att.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Start Attendance Session Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Start GPS Attendance Session"
        subtitle="Students inside the configured campus radius can check in during this window."
      >
        <form onSubmit={handleCreateSession} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={sessionForm.departmentId}
                onChange={(e) => setSessionForm({ ...sessionForm, departmentId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {catalog?.departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
              <select
                value={sessionForm.semesterId}
                onChange={(e) => setSessionForm({ ...sessionForm, semesterId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {catalog?.semesters.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Section</label>
              <select
                value={sessionForm.sectionId}
                onChange={(e) => setSessionForm({ ...sessionForm, sectionId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {catalog?.sections.map((sec) => (
                  <option key={sec.id} value={sec.id}>{sec.name} ({sec.semester_name})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
              <select
                value={sessionForm.subjectId}
                onChange={(e) => setSessionForm({ ...sessionForm, subjectId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {catalog?.subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campus Geofence</label>
              <select
                value={sessionForm.campusLocationId}
                onChange={(e) => setSessionForm({ ...sessionForm, campusLocationId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {catalog?.campusLocations.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.radius_meters}m)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (minutes)</label>
              <input
                type="number"
                min={5}
                max={180}
                value={sessionForm.durationMinutes}
                onChange={(e) => setSessionForm({ ...sessionForm, durationMinutes: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={sessionForm.sessionDate}
                onChange={(e) => setSessionForm({ ...sessionForm, sessionDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Class Start Time</label>
              <input
                type="time"
                value={sessionForm.startTime}
                onChange={(e) => setSessionForm({ ...sessionForm, startTime: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Lecture Topic / Notes</label>
            <input
              value={sessionForm.notes}
              onChange={(e) => setSessionForm({ ...sessionForm, notes: e.target.value })}
              placeholder="e.g. Indexing & Query Plans"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-bold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">Launch Session</button>
          </div>
        </form>
      </Modal>

      {/* Attendance Correction Modal */}
      <Modal
        open={Boolean(correctTarget)}
        onClose={() => setCorrectTarget(null)}
        title={`Correct Attendance: ${correctTarget?.student_name || ''}`}
        subtitle="Manual edits are permanently logged in the audit trail."
      >
        <form onSubmit={handleCorrectAttendance} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Attendance Status</label>
            <select
              value={correctStatus}
              onChange={(e) => setCorrectStatus(e.target.value as AttendanceRecord['attendance_status'])}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              <option value="PRESENT">PRESENT</option>
              <option value="ABSENT">ABSENT</option>
              <option value="LATE">LATE</option>
              <option value="EXCUSED">EXCUSED</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mandatory Audit Reason</label>
            <input
              required
              value={correctReason}
              onChange={(e) => setCorrectReason(e.target.value)}
              placeholder="e.g. Approved medical leave / Lab duty"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCorrectTarget(null)} className="px-4 py-2 rounded-xl border text-xs font-bold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">Update & Log</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
