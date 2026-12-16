import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Building2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Layers,
  MapPin,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { StatCard } from '../components/StatCard';
import { HorizontalBarChart, VerticalBarChart } from '../components/Charts';
import { Badge } from '../components/Badge';
import type { AuditLog } from '../types';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [deptStats, setDeptStats] = useState<any[]>([]);
  const [audits, setAudits] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    apiClient
      .getAdminDashboard()
      .then((res) => {
        if (!mounted) return;
        setStats(res.stats);
        setDeptStats(res.departmentStats || []);
        setAudits(res.recentAudits || []);
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  if (loading || !stats) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Loading administration analytics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            Administration Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Institution-wide overview of students, faculty, GPS attendance, examinations, and audit trails.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/students"
            className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700 transition-colors"
          >
            + Manage Students
          </Link>
          <Link
            to="/settings"
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#0F172A] hover:bg-slate-50"
          >
            Geofence Settings
          </Link>
        </div>
      </div>

      {/* 8 Admin KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Students" value={stats.totalStudents} icon={GraduationCap} accent="blue" />
        <StatCard title="Total Faculty" value={stats.totalFaculty} icon={Users} accent="indigo" />
        <StatCard title="Total Departments" value={stats.totalDepartments} icon={Building2} accent="blue" />
        <StatCard title="Total Courses" value={stats.totalCourses} icon={BookOpen} accent="indigo" />
        <StatCard title="Total Classes" value={stats.totalClasses} subtitle="Active sections" icon={Layers} accent="blue" />
        <StatCard
          title="Today's Attendance"
          value={`${stats.todayAttendancePercentage}%`}
          subtitle="Campus GPS verified"
          icon={MapPin}
          accent={stats.todayAttendancePercentage >= 75 ? 'green' : 'red'}
        />
        <StatCard title="Total Examinations" value={stats.totalExaminations} icon={ClipboardCheck} accent="indigo" />
        <StatCard
          title="Pending Activities"
          value={stats.pendingActivities}
          subtitle="Marks awaiting approval"
          icon={Clock}
          accent="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VerticalBarChart
          title="Department-wise Student Enrollment"
          data={deptStats.map((d) => ({
            label: d.code,
            value: Number(d.student_count || 0),
          }))}
        />
        <HorizontalBarChart
          title="Weekly Attendance Trend (%)"
          data={[
            { label: 'Monday', value: 94, color: '#2563EB' },
            { label: 'Tuesday', value: 91, color: '#4F46E5' },
            { label: 'Wednesday', value: 89, color: '#2563EB' },
            { label: 'Thursday', value: 93, color: '#16A34A' },
            { label: 'Friday', value: 86, color: '#4F46E5' },
            { label: 'Saturday', value: 78, color: '#F59E0B' },
          ]}
          thresholdWarn={75}
        />
      </div>

      {/* Recent Audit Logs & Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#2563EB]" />
              <h3 className="text-sm font-bold text-[#0F172A]">Recent Security & Academic Audit Trail</h3>
            </div>
            <Link to="/settings" className="text-xs font-semibold text-[#2563EB] hover:underline">
              View All
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {audits.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No audit events recorded yet.</p>
            ) : (
              audits.map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="indigo">{log.action}</Badge>
                      <span className="text-xs font-semibold text-[#0F172A]">
                        {log.actor_name || 'System'}
                      </span>
                    </div>
                    {log.reason && <p className="text-xs text-slate-500 mt-1">{log.reason}</p>}
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#4F46E5]" />
            <h3 className="text-sm font-bold text-[#0F172A]">Administrative Workflows</h3>
          </div>
          <div className="space-y-2 pt-1">
            {[
              { label: 'Review & Publish Exam Results', to: '/marks', desc: 'Approve faculty marks & publish' },
              { label: 'Configure Campus GPS Radius', to: '/settings', desc: 'Set lat/lng & 100m geofence' },
              { label: 'Manage Weekly Timetables', to: '/timetable', desc: 'Conflict-checked scheduling' },
              { label: 'Publish Campus Announcements', to: '/announcements', desc: 'Notify students & faculty' },
              { label: 'Download Institutional Reports', to: '/reports', desc: 'Export CSV & PDF analytics' },
            ].map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="block p-3 rounded-xl border border-slate-200/80 hover:border-[#2563EB] hover:bg-blue-50/40 transition-all"
              >
                <p className="text-xs font-bold text-[#0F172A]">{item.label}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
