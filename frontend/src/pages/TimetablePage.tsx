import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Plus } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import type { AcademicCatalog, DayOfWeek, FacultyRecord, TimetableSlot } from '../types';

const DAYS: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export const TimetablePage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isFaculty = user?.role === 'FACULTY';
  const isStudent = user?.role === 'STUDENT';

  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [catalog, setCatalog] = useState<AcademicCatalog | null>(null);
  const [facultyList, setFacultyList] = useState<FacultyRecord[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    departmentId: '1',
    semesterId: '1',
    sectionId: '1',
    subjectId: '1',
    facultyId: '1',
    dayOfWeek: 'MONDAY' as DayOfWeek,
    startTime: '11:30',
    endTime: '12:30',
    classroom: 'LH-301',
  });

  const load = async () => {
    const [tt, cat, fac] = await Promise.all([
      apiClient.listTimetable(),
      apiClient.getCatalog(),
      apiClient.listFaculty(),
    ]);
    setSlots(tt);
    setCatalog(cat);
    setFacultyList(fac);
  };

  useEffect(() => {
    load();
  }, []);

  const visibleSlots = useMemo(() => {
    if (isStudent && user?.sectionId) {
      return slots.filter((s) => s.section_id === user.sectionId && s.is_published === 1);
    }
    if (isFaculty && user?.facultyId) {
      return slots.filter((s) => s.faculty_id === user.facultyId);
    }
    return slots;
  }, [slots, isStudent, isFaculty, user]);

  const todayName = useMemo(() => {
    const dayIdx = new Date().getDay();
    const map: Record<number, DayOfWeek> = {
      1: 'MONDAY',
      2: 'TUESDAY',
      3: 'WEDNESDAY',
      4: 'THURSDAY',
      5: 'FRIDAY',
      6: 'SATURDAY',
    };
    return map[dayIdx] || 'MONDAY';
  }, []);

  const todaySlots = useMemo(
    () =>
      visibleSlots
        .filter((s) => s.day_of_week === todayName)
        .sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [visibleSlots, todayName]
  );

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      await apiClient.createTimetableEntry(form);
      setModalOpen(false);
      setSuccess('Timetable slot scheduled with zero classroom or faculty conflicts.');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            Weekly Class Timetable
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monday to Saturday academic schedule with automated classroom & faculty conflict prevention.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" /> Schedule Class Slot
          </button>
        )}
      </div>

      {success && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#16A34A]">
          {success}
        </div>
      )}

      {/* Today's Classes Strip */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200/70 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-4 h-4 text-[#2563EB]" />
          <h2 className="text-sm font-bold text-[#0F172A]">Today's Schedule ({todayName})</h2>
        </div>
        {todaySlots.length === 0 ? (
          <p className="text-xs text-slate-600">No lectures scheduled for today.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {todaySlots.map((slot) => (
              <div key={slot.id} className="bg-white rounded-xl border border-blue-100 p-3.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#2563EB]">{slot.subject_code}</span>
                  <Badge variant="indigo">{slot.classroom}</Badge>
                </div>
                <p className="text-sm font-bold text-[#0F172A] mt-1">{slot.subject_name}</p>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{slot.faculty_name}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Monday–Saturday Weekly Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {DAYS.map((day) => {
          const daySlots = visibleSlots
            .filter((s) => s.day_of_week === day)
            .sort((a, b) => a.start_time.localeCompare(b.start_time));
          return (
            <div key={day} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
                <span className="text-xs font-extrabold tracking-wider text-[#0F172A]">{day}</span>
                <Badge variant={day === todayName ? 'blue' : 'slate'}>
                  {daySlots.length} {daySlots.length === 1 ? 'Class' : 'Classes'}
                </Badge>
              </div>
              <div className="p-4 space-y-3 flex-1">
                {daySlots.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No scheduled lectures</p>
                ) : (
                  daySlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="p-3.5 rounded-xl border border-slate-200/80 hover:border-[#2563EB]/50 transition-all"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#4F46E5]">{slot.subject_code}</span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                          <MapPin className="w-3 h-3 text-[#2563EB]" /> {slot.classroom}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#0F172A] mt-1">{slot.subject_name}</p>
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>{slot.faculty_name}</span>
                        <span className="font-mono font-semibold text-slate-700">
                          {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Slot Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Timetable Slot"
        subtitle="System automatically blocks overlapping classrooms, faculty, or section bookings."
      >
        <form onSubmit={handleCreateSlot} className="space-y-3">
          {error && (
            <div className="px-3 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#DC2626]">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Day</label>
              <select
                value={form.dayOfWeek}
                onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value as DayOfWeek })}
                className="w-full px-3 py-2 text-sm border rounded-xl bg-white"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Classroom</label>
              <input
                required
                value={form.classroom}
                onChange={(e) => setForm({ ...form, classroom: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Start Time</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">End Time</label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
              <select
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-xl bg-white"
              >
                {catalog?.subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Faculty</label>
              <select
                value={form.facultyId}
                onChange={(e) => setForm({ ...form, facultyId: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-xl bg-white"
              >
                {facultyList.map((f) => (
                  <option key={f.id} value={f.id}>{f.full_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Semester</label>
              <select
                value={form.semesterId}
                onChange={(e) => setForm({ ...form, semesterId: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-xl bg-white"
              >
                {catalog?.semesters.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Section</label>
              <select
                value={form.sectionId}
                onChange={(e) => setForm({ ...form, sectionId: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-xl bg-white"
              >
                {catalog?.sections.map((sec) => (
                  <option key={sec.id} value={sec.id}>{sec.name} ({sec.semester_name})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-bold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">Save Slot</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
