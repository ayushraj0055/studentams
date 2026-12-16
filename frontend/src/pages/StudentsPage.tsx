import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  Upload,
  UserX,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { exportToCsv } from '../services/exportUtils';
import type { AcademicCatalog, StudentRecord } from '../types';

export const StudentsPage: React.FC = () => {
  const { user, searchQuery } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [catalog, setCatalog] = useState<AcademicCatalog | null>(null);
  const [deptFilter, setDeptFilter] = useState<string>('');
  const [localSearch, setLocalSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [viewing, setViewing] = useState<StudentRecord | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState(
    'fullName,email,rollNumber,departmentId,courseId,semesterId,sectionId,phone\nNeha Gupta,neha.gupta@studentams.edu,CSE24A005,1,1,1,1,+91-98200-30009'
  );

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    rollNumber: '',
    registrationNumber: '',
    phone: '',
    departmentId: '1',
    courseId: '1',
    semesterId: '1',
    sectionId: '1',
    admissionYear: '2026',
    gender: 'MALE',
    guardianName: '',
    guardianPhone: '',
    address: '',
    status: 'ACTIVE',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [stList, cat] = await Promise.all([apiClient.listStudents(), apiClient.getCatalog()]);
      setStudents(stList);
      setCatalog(cat);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = (localSearch || searchQuery).trim().toLowerCase();
    return students.filter((s) => {
      if (deptFilter && String(s.department_id) !== deptFilter) return false;
      if (!q) return true;
      return (
        s.full_name.toLowerCase().includes(q) ||
        s.roll_number.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [students, deptFilter, localSearch, searchQuery]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      fullName: '',
      email: '',
      rollNumber: '',
      registrationNumber: '',
      phone: '',
      departmentId: String(catalog?.departments[0]?.id || 1),
      courseId: String(catalog?.courses[0]?.id || 1),
      semesterId: String(catalog?.semesters[0]?.id || 1),
      sectionId: String(catalog?.sections[0]?.id || 1),
      admissionYear: '2026',
      gender: 'MALE',
      guardianName: '',
      guardianPhone: '',
      address: '',
      status: 'ACTIVE',
    });
    setModalOpen(true);
  };

  const openEdit = (st: StudentRecord) => {
    setEditing(st);
    setForm({
      fullName: st.full_name,
      email: st.email,
      rollNumber: st.roll_number,
      registrationNumber: st.registration_number || '',
      phone: st.phone || '',
      departmentId: String(st.department_id),
      courseId: String(st.course_id),
      semesterId: String(st.semester_id),
      sectionId: String(st.section_id),
      admissionYear: String(st.admission_year),
      gender: st.gender || 'OTHER',
      guardianName: st.guardian_name || '',
      guardianPhone: st.guardian_phone || '',
      address: st.address || '',
      status: st.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      if (editing) {
        await apiClient.updateStudent(editing.id, form);
        setMessage({ type: 'ok', text: `Updated student ${form.fullName}.` });
      } else {
        await apiClient.createStudent(form);
        setMessage({ type: 'ok', text: `Added student ${form.fullName} (${form.rollNumber}).` });
      }
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      setMessage({ type: 'err', text: err.message });
    }
  };

  const handleDeactivateOrDelete = async (st: StudentRecord, permanent: boolean) => {
    try {
      await apiClient.deleteStudent(st.id, permanent);
      setMessage({
        type: 'ok',
        text: permanent ? `Deleted ${st.full_name}.` : `Deactivated ${st.full_name}.`,
      });
      await loadData();
    } catch (err: any) {
      setMessage({ type: 'err', text: err.message });
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCsvText(reader.result);
    };
    reader.readAsText(file);
  };

  const handleBulkImport = async () => {
    try {
      const lines = csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) throw new Error('Provide a CSV header row and at least one student row.');
      const headers = lines[0].split(',').map((h) => h.trim());
      const rows = lines.slice(1).map((line) => {
        const cols = line.split(',').map((c) => c.trim());
        const obj: Record<string, string> = {};
        headers.forEach((h, i) => {
          obj[h] = cols[i] || '';
        });
        return obj;
      });
      const res: any = await apiClient.bulkImportStudents(rows);
      setMessage({
        type: 'ok',
        text: `Imported ${res.importedCount} student(s). ${
          res.errors?.length ? `${res.errors.length} failed.` : ''
        }`,
      });
      setImportOpen(false);
      await loadData();
    } catch (err: any) {
      setMessage({ type: 'err', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            {isAdmin ? 'Student Management' : 'Student Directory'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage enrollments, roll numbers, department/semester assignments, and bulk CSV imports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'students_directory.csv',
                filtered.map((s) => ({
                  RollNumber: s.roll_number,
                  FullName: s.full_name,
                  Email: s.email,
                  Department: s.department_code,
                  Semester: s.semester_name,
                  Section: s.section_name,
                  Status: s.status,
                }))
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="w-4 h-4" /> Import CSV / Excel
              </button>
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700 shadow-xs"
              >
                <Plus className="w-4 h-4" /> Add Student
              </button>
            </>
          )}
        </div>
      </div>

      {message && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold ${
            message.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-[#16A34A]'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-wrap items-center gap-3 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter by name, roll number, or email..."
            className="w-full pl-10 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="">All Departments</option>
          {catalog?.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.code} — {d.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Roll No.</th>
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Semester & Section</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading students...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No matching students found.
                  </td>
                </tr>
              ) : (
                filtered.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#2563EB]">
                      {st.roll_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#0F172A]">{st.full_name}</p>
                      <p className="text-xs text-slate-500">{st.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                      {st.department_code} • {st.course_name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {st.semester_name} ({st.section_name})
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={st.status === 'ACTIVE' ? 'green' : st.status === 'INACTIVE' ? 'red' : 'blue'}>
                        {st.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewing(st)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#2563EB] hover:bg-blue-50"
                          title="View Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(st)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#4F46E5] hover:bg-indigo-50"
                              title="Edit Student"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeactivateOrDelete(st, false)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#F59E0B] hover:bg-amber-50"
                              title="Deactivate Account"
                            >
                              <UserX className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeactivateOrDelete(st, true)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#DC2626] hover:bg-red-50"
                              title="Delete Permanently"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Student Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Student: ${editing.full_name}` : 'Add New Student'}
        subtitle="Assign roll number, department, course, semester, and class section."
      >
        <form onSubmit={handleSave} className="space-y-4">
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Roll Number</label>
              <input
                required
                value={form.rollNumber}
                onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
              <select
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {catalog?.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
              <select
                value={form.semesterId}
                onChange={(e) => setForm({ ...form, semesterId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {catalog?.semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.academic_year})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Section</label>
              <select
                value={form.sectionId}
                onChange={(e) => setForm({ ...form, sectionId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {catalog?.sections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name} ({sec.semester_name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
            >
              {editing ? 'Save Changes' : 'Create Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Profile Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.full_name || 'Student Profile'}
        subtitle={viewing ? `${viewing.roll_number} • ${viewing.department_name}` : ''}
      >
        {viewing && (
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Email</p>
              <p className="font-semibold">{viewing.email}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Phone</p>
              <p className="font-semibold">{viewing.phone || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Course & Semester</p>
              <p className="font-semibold">
                {viewing.course_name} • {viewing.semester_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Section & Admission Year</p>
              <p className="font-semibold">
                {viewing.section_name} • {viewing.admission_year}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Guardian</p>
              <p className="font-semibold">
                {viewing.guardian_name || '—'} ({viewing.guardian_phone || '—'})
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Address</p>
              <p className="font-semibold">{viewing.address || '—'}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk Import Students (CSV / Excel Export)"
        subtitle="Upload a .csv file exported from Excel or paste CSV rows below."
      >
        <div className="space-y-4">
          <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} className="text-xs" />
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full p-3 font-mono text-xs border border-slate-200 rounded-xl bg-slate-50"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkImport}
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold"
            >
              Import Students
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
