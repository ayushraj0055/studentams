import React, { useEffect, useState } from 'react';
import { BookOpen, Eye, Plus, UserPlus } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import type { AcademicCatalog, FacultyRecord } from '../types';

export const FacultyPage: React.FC = () => {
  const [faculty, setFaculty] = useState<FacultyRecord[]>([]);
  const [catalog, setCatalog] = useState<AcademicCatalog | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<FacultyRecord | null>(null);
  const [profileTarget, setProfileTarget] = useState<FacultyRecord | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    employeeCode: '',
    departmentId: '1',
    designation: 'Assistant Professor',
    qualification: '',
    specialization: '',
    officeRoom: '',
    phone: '',
  });

  const [assignForm, setAssignForm] = useState({
    subjectId: '1',
    sectionId: '1',
  });

  const load = async () => {
    const [fac, cat] = await Promise.all([apiClient.listFaculty(), apiClient.getCatalog()]);
    setFaculty(fac);
    setCatalog(cat);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.createFaculty(form);
    setCreateOpen(false);
    setMsg(`Added faculty member ${form.fullName}.`);
    await load();
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget) return;
    await apiClient.assignFacultySubject(assignTarget.id, {
      subjectId: Number(assignForm.subjectId),
      sectionId: Number(assignForm.sectionId),
    });
    setAssignTarget(null);
    setMsg(`Assigned subject & section to ${assignTarget.full_name}.`);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Faculty Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage faculty profiles, departments, and subject-section teaching assignments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add Faculty
        </button>
      </div>

      {msg && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#16A34A]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {faculty.map((f) => (
          <div key={f.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono font-bold text-[#4F46E5]">{f.employee_code}</span>
                  <h3 className="text-base font-bold text-[#0F172A] mt-0.5">{f.full_name}</h3>
                  <p className="text-xs text-slate-500">
                    {f.designation} • {f.department_code}
                  </p>
                </div>
                <Badge variant={f.status === 'ACTIVE' ? 'green' : 'red'}>{f.status}</Badge>
              </div>

              <div className="mt-4 space-y-1 text-xs text-slate-600">
                <p>Email: {f.email}</p>
                <p>Office: {f.office_room || '—'}</p>
                <p>Specialization: {f.specialization || '—'}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Assigned Classes ({f.assignments.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {f.assignments.length === 0 ? (
                    <span className="text-xs text-slate-400">No subjects assigned yet</span>
                  ) : (
                    f.assignments.map((a) => (
                      <Badge key={a.id} variant="blue">
                        {a.subject_code} ({a.section_name})
                      </Badge>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setProfileTarget(f)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Eye className="w-3.5 h-3.5" /> Profile
              </button>
              <button
                type="button"
                onClick={() => setAssignTarget(f)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-50 text-[#4F46E5] text-xs font-bold hover:bg-indigo-100"
              >
                <BookOpen className="w-3.5 h-3.5" /> Assign Class
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Faculty Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add New Faculty">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employee Code</label>
              <input
                required
                placeholder="FAC-CSE-105"
                value={form.employeeCode}
                onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {catalog?.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Designation</label>
              <input
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Office Room</label>
              <input
                value={form.officeRoom}
                onChange={(e) => setForm({ ...form, officeRoom: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">
              Save Faculty
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Subject Modal */}
      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Subject to ${assignTarget?.full_name || ''}`}
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
            <select
              value={assignForm.subjectId}
              onChange={(e) => setAssignForm({ ...assignForm, subjectId: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {catalog?.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Class Section</label>
            <select
              value={assignForm.sectionId}
              onChange={(e) => setAssignForm({ ...assignForm, sectionId: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {catalog?.sections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.semester_name} — {sec.name} ({sec.room_number})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAssignTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold"
            >
              Cancel
            </button>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-bold">
              <UserPlus className="w-3.5 h-3.5" /> Assign Subject
            </button>
          </div>
        </form>
      </Modal>

      {/* Profile Modal */}
      <Modal
        open={Boolean(profileTarget)}
        onClose={() => setProfileTarget(null)}
        title={profileTarget?.full_name || 'Faculty Profile'}
        subtitle={profileTarget?.employee_code}
      >
        {profileTarget && (
          <div className="space-y-3 text-sm">
            <p><span className="text-slate-500">Department:</span> <strong>{profileTarget.department_name}</strong></p>
            <p><span className="text-slate-500">Designation:</span> <strong>{profileTarget.designation}</strong></p>
            <p><span className="text-slate-500">Qualification:</span> <strong>{profileTarget.qualification || '—'}</strong></p>
            <p><span className="text-slate-500">Specialization:</span> <strong>{profileTarget.specialization || '—'}</strong></p>
            <p><span className="text-slate-500">Office Room:</span> <strong>{profileTarget.office_room || '—'}</strong></p>
            <p><span className="text-slate-500">Phone:</span> <strong>{profileTarget.phone || '—'}</strong></p>
          </div>
        )}
      </Modal>
    </div>
  );
};
