import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  ClipboardList,
  FileSpreadsheet,
  MapPin,
  Users,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/StatCard';
import { Badge } from '../components/Badge';
import type { AttendanceSession, FacultyRecord, TimetableSlot } from '../types';

export const FacultyDashboard: React.FC = () => {
  const { user } = useAuth();
  const [facultyProfile, setFacultyProfile] = useState<FacultyRecord | null>(null);
  const [studentCount, setStudentCount] = useState(0);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [pendingMarksCount, setPendingMarksCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      apiClient.listFaculty(),
      apiClient.listStudents(),
      apiClient.listActiveSessions(),
      apiClient.listTimetable(),
      apiClient.listMarks(),
    ]).then(([facList, stList, sessList, ttList, marksList]) => {
      const me = facList.find((f) => f.id === user.facultyId) || facList[0] || null;
      setFacultyProfile(me);
      setStudentCount(stList.length);
      setSessions(sessList);
      setTimetable(ttList.filter((t) => t.faculty_id === user.facultyId));
      setPendingMarksCount(marksList.filter((m) => m.approval_status === 'DRAFT').length);
    });
  }, [user]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#2563EB] text-white p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-100">
            Faculty Workspace • {user?.employeeCode || 'FACULTY'}
          </p>
          <h1 className="text-2xl font-extrabold mt-1">Welcome, {user?.fullName}</h1>
          <p className="text-sm text-indigo-100 mt-1">
            Launch GPS attendance sessions, review location check-ins, and submit student marks.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/attendance"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#2563EB] text-xs font-bold hover:bg-blue-50"
          >
            <MapPin className="w-4 h-4" /> Start GPS Session
          </Link>
          <Link
            to="/marks"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-bold hover:bg-white/20"
          >
            <FileSpreadsheet className="w-4 h-4" /> Marks Entry
          </Link>
        </div>
      </div>

      {/* 5 Faculty Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Assigned Subjects"
          value={facultyProfile?.assignments.length || 0}
          icon={BookOpen}
          accent="blue"
        />
        <StatCard title="Total Students" value={studentCount} icon={Users} accent="indigo" />
        <StatCard title="Classes Scheduled" value={timetable.length} icon={Calendar} accent="blue" />
        <StatCard title="Attendance Sessions" value={sessions.length} icon={MapPin} accent="green" />
        <StatCard title="Pending Marks Drafts" value={pendingMarksCount} icon={ClipboardList} accent="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#0F172A]">My Assigned Subjects & Sections</h2>
            <Link to="/faculty-classes" className="text-xs font-semibold text-[#2563EB] hover:underline">
              Manage All
            </Link>
          </div>
          <div className="space-y-3">
            {facultyProfile?.assignments.map((a) => (
              <div key={a.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono font-bold text-[#4F46E5]">{a.subject_code}</p>
                  <p className="text-sm font-bold text-[#0F172A]">{a.subject_name}</p>
                  <p className="text-xs text-slate-500">{a.semester_name} • {a.section_name}</p>
                </div>
                <Link
                  to="/attendance"
                  className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
                >
                  Take Attendance
                </Link>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#0F172A]">Recent Attendance Sessions</h2>
            <Link to="/attendance" className="text-xs font-semibold text-[#2563EB] hover:underline">
              View Attendance Log
            </Link>
          </div>
          <div className="space-y-3">
            {sessions.slice(0, 4).map((s) => (
              <div key={s.id} className="p-3.5 rounded-xl border border-slate-200/80 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#0F172A]">{s.subject_code} — {s.subject_name}</p>
                  <p className="text-[11px] text-slate-500">
                    {s.session_date} • {s.section_name} • {s.session_code}
                  </p>
                </div>
                <Badge variant={s.status === 'ACTIVE' ? 'green' : 'slate'}>{s.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
