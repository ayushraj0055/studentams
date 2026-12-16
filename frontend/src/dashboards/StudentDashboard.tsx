import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  ClipboardCheck,
  GraduationCap,
  MapPin,
  Megaphone,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/StatCard';
import { DonutGauge, HorizontalBarChart } from '../components/Charts';
import { Badge } from '../components/Badge';
import type {
  Announcement,
  AttendanceSession,
  Examination,
  MarkRecord,
  SubjectAttendanceSummary,
  TimetableSlot,
} from '../types';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [attendancePct, setAttendancePct] = useState(100);
  const [lowWarn, setLowWarn] = useState(false);
  const [subjectAtt, setSubjectAtt] = useState<SubjectAttendanceSummary[]>([]);
  const [marks, setMarks] = useState<MarkRecord[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [exams, setExams] = useState<Examination[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [activeSessions, setActiveSessions] = useState<AttendanceSession[]>([]);
  const [totalSubjects, setTotalSubjects] = useState(4);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      user.studentId ? apiClient.getStudentAttendance(user.studentId) : Promise.resolve(null),
      user.studentId ? apiClient.getStudentMarks(user.studentId) : Promise.resolve([]),
      apiClient.listTimetable(),
      apiClient.listExaminations(),
      apiClient.listAnnouncements(),
      apiClient.listActiveSessions(),
      apiClient.getCatalog(),
    ]).then(([att, mList, tt, exList, annList, sessList, cat]) => {
      if (att) {
        setAttendancePct(att.summary.overallPercentage);
        setLowWarn(att.summary.lowAttendanceWarning);
        setSubjectAtt(att.subjectSummary);
      }
      setMarks(mList);
      setTimetable(tt.filter((t) => t.section_id === user.sectionId));
      setExams(exList.filter((e) => e.status !== 'PUBLISHED'));
      setAnnouncements(annList.slice(0, 3));
      setActiveSessions(sessList);
      setTotalSubjects(cat.subjects.filter((s) => s.semester_id === user.semesterId).length || cat.subjects.length);
    });
  }, [user]);

  const latestMark = marks[0];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-100">
            Student Academic Portal • {user?.rollNumber || 'Student'}
          </p>
          <h1 className="text-2xl font-extrabold mt-1">Welcome back, {user?.fullName}</h1>
          <p className="text-sm text-blue-100 mt-1">
            Track your live GPS attendance, semester marks, class schedule, and upcoming examinations.
          </p>
        </div>
        <Link
          to="/attendance"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#2563EB] text-xs font-bold shadow-sm hover:bg-blue-50"
        >
          <MapPin className="w-4 h-4" />
          {activeSessions.length > 0
            ? `${activeSessions.length} Live Session Open — Check In`
            : 'Open GPS Attendance'}
        </Link>
      </div>

      {lowWarn && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs font-semibold text-[#DC2626]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Attendance Alert: Your overall attendance ({attendancePct}%) is below the 75% minimum requirement.
        </div>
      )}

      {/* KPI Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Attendance Percentage"
          value={`${attendancePct}%`}
          subtitle={lowWarn ? 'Below 75% threshold' : 'Good standing'}
          icon={MapPin}
          accent={lowWarn ? 'red' : 'green'}
        />
        <StatCard
          title="Current Semester"
          value="Semester 5"
          subtitle="Academic Year 2026–27"
          icon={GraduationCap}
          accent="blue"
        />
        <StatCard title="Total Subjects" value={totalSubjects} subtitle="Enrolled this semester" icon={BookOpen} accent="indigo" />
        <StatCard title="Upcoming Classes" value={timetable.length} subtitle="Weekly scheduled lectures" icon={Calendar} accent="blue" />
        <StatCard
          title="Latest Marks"
          value={latestMark ? `${latestMark.total_marks}/${latestMark.max_marks}` : 'Pending'}
          subtitle={latestMark ? `${latestMark.subject_code} (Grade ${latestMark.grade})` : 'No published results yet'}
          icon={Award}
          accent="green"
        />
        <StatCard title="Upcoming Examinations" value={exams.length} subtitle="Scheduled assessments" icon={ClipboardCheck} accent="amber" />
      </div>

      {/* Charts + Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
          <DonutGauge
            percentage={attendancePct}
            label="Attendance Overview"
            sublabel="Minimum required: 75% across subjects"
          />
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
            {subjectAtt.slice(0, 3).map((s) => (
              <div key={s.subjectId} className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{s.subjectCode}</span>
                <Badge variant={s.percentage < 75 ? 'red' : 'green'}>{s.percentage}%</Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          <HorizontalBarChart
            title="Academic Performance by Subject (%)"
            data={marks.map((m) => ({
              label: `${m.subject_code} — ${m.subject_name}`,
              value: Number(m.percentage),
              helper: `Grade ${m.grade}`,
            }))}
            thresholdWarn={40}
          />
        </div>
      </div>

      {/* Weekly Timetable Snapshot & Recent Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#0F172A]">Weekly Timetable Highlights</h3>
            <Link to="/timetable" className="text-xs font-semibold text-[#2563EB] hover:underline">Full Calendar</Link>
          </div>
          <div className="space-y-2.5">
            {timetable.slice(0, 5).map((slot) => (
              <div key={slot.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <p className="font-bold text-[#0F172A]">{slot.subject_code} — {slot.subject_name}</p>
                  <p className="text-slate-500">{slot.faculty_name} • Room {slot.classroom}</p>
                </div>
                <div className="text-right">
                  <Badge variant="indigo">{slot.day_of_week.slice(0, 3)}</Badge>
                  <p className="font-mono text-[11px] text-slate-600 mt-1">{slot.start_time.slice(0, 5)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#4F46E5]" />
              <h3 className="text-sm font-bold text-[#0F172A]">Recent Announcements</h3>
            </div>
            <Link to="/announcements" className="text-xs font-semibold text-[#2563EB] hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className="p-3.5 rounded-xl border border-slate-200/80">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#0F172A]">{a.title}</p>
                  <Badge variant={a.priority === 'URGENT' ? 'red' : a.priority === 'IMPORTANT' ? 'amber' : 'blue'}>
                    {a.priority}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{a.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
