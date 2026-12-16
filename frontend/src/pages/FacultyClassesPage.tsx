import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileSpreadsheet, MapPin } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/Badge';
import type { FacultyRecord } from '../types';

export const FacultyClassesPage: React.FC = () => {
  const { user } = useAuth();
  const [faculty, setFaculty] = useState<FacultyRecord | null>(null);

  useEffect(() => {
    apiClient.listFaculty().then((list) => {
      setFaculty(list.find((f) => f.id === user?.facultyId) || list[0] || null);
    });
  }, [user?.facultyId]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">My Assigned Classes</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Subjects and sections assigned to you for attendance tracking and marks entry.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {faculty?.assignments.map((a) => (
          <div key={a.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <Badge variant="indigo">{a.subject_code}</Badge>
                <h3 className="text-lg font-bold text-[#0F172A] mt-2">{a.subject_name}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {a.semester_name} • {a.section_name} • Academic Year {a.academic_year}
                </p>
              </div>
              <BookOpen className="w-5 h-5 text-[#2563EB]" />
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Link
                to="/attendance"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
              >
                <MapPin className="w-3.5 h-3.5" /> Start Attendance
              </Link>
              <Link
                to="/marks"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#0F172A] hover:bg-slate-50"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Enter Marks
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
