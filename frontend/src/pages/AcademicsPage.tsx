import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import type { AcademicCatalog } from '../types';

type TabKey = 'departments' | 'courses' | 'semesters' | 'sections' | 'subjects';

export const AcademicsPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as TabKey) || 'departments';

  const [catalog, setCatalog] = useState<AcademicCatalog | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [deptForm, setDeptForm] = useState({ code: '', name: '', hodName: '', description: '' });
  const [courseForm, setCourseForm] = useState({ departmentId: '1', code: '', name: '', degreeType: 'B.Tech', durationSemesters: '8' });
  const [semForm, setSemForm] = useState({ courseId: '1', semesterNumber: '6', name: 'Semester 6', academicYear: '2026-27' });
  const [secForm, setSecForm] = useState({ semesterId: '1', name: 'Section C', capacity: '60', roomNumber: 'LH-303' });
  const [subForm, setSubForm] = useState({
    departmentId: '1',
    courseId: '1',
    semesterId: '1',
    code: '',
    name: '',
    credits: '4',
    subjectType: 'THEORY',
  });

  const load = async () => {
    const data = await apiClient.getCatalog();
    setCatalog(data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'departments') await apiClient.createDepartment(deptForm);
    if (activeTab === 'courses') await apiClient.createCourse(courseForm);
    if (activeTab === 'semesters') await apiClient.createSemester(semForm);
    if (activeTab === 'sections') await apiClient.createSection(secForm);
    if (activeTab === 'subjects') await apiClient.createSubject(subForm);
    setModalOpen(false);
    setMsg(`Created new ${activeTab.slice(0, -1)} successfully.`);
    await load();
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'departments', label: 'Departments' },
    { key: 'courses', label: 'Courses' },
    { key: 'semesters', label: 'Semesters & Years' },
    { key: 'sections', label: 'Class Sections' },
    { key: 'subjects', label: 'Subjects' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Academic Structure</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure departments, degree courses, semesters, academic years, sections, and subjects.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" /> Add {activeTab.slice(0, -1)}
          </button>
        )}
      </div>

      {msg && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#16A34A]">
          {msg}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSearchParams({ tab: t.key })}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === t.key
                ? 'bg-[#2563EB] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
        {activeTab === 'departments' && (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Department Name</th>
                <th className="py-3 px-4">HOD</th>
                <th className="py-3 px-4">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog?.departments.map((d) => (
                <tr key={d.id}>
                  <td className="py-3 px-4 font-mono font-bold text-[#2563EB]">{d.code}</td>
                  <td className="py-3 px-4 font-semibold">{d.name}</td>
                  <td className="py-3 px-4 text-slate-600">{d.hod_name || '—'}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">{d.description || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'courses' && (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Course Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Degree & Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog?.courses.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 font-mono font-bold text-[#2563EB]">{c.code}</td>
                  <td className="py-3 px-4 font-semibold">{c.name}</td>
                  <td className="py-3 px-4">{c.department_name}</td>
                  <td className="py-3 px-4">
                    <Badge variant="indigo">{c.degree_type}</Badge> ({c.duration_semesters} sems)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'semesters' && (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">Semester</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4">Academic Year</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog?.semesters.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 font-semibold">{s.name}</td>
                  <td className="py-3 px-4">{s.course_name}</td>
                  <td className="py-3 px-4 font-mono">{s.academic_year}</td>
                  <td className="py-3 px-4">
                    <Badge variant={s.is_current ? 'green' : 'slate'}>{s.is_current ? 'Current' : 'Archived'}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'sections' && (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">Section</th>
                <th className="py-3 px-4">Semester</th>
                <th className="py-3 px-4">Room</th>
                <th className="py-3 px-4">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog?.sections.map((sec) => (
                <tr key={sec.id}>
                  <td className="py-3 px-4 font-semibold">{sec.name}</td>
                  <td className="py-3 px-4">{sec.semester_name}</td>
                  <td className="py-3 px-4 font-mono">{sec.room_number || '—'}</td>
                  <td className="py-3 px-4">{sec.capacity} seats</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'subjects' && (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Subject Name</th>
                <th className="py-3 px-4">Dept / Sem</th>
                <th className="py-3 px-4">Type & Credits</th>
                <th className="py-3 px-4">Marks Scheme</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog?.subjects.map((sub) => (
                <tr key={sub.id}>
                  <td className="py-3 px-4 font-mono font-bold text-[#2563EB]">{sub.code}</td>
                  <td className="py-3 px-4 font-semibold">{sub.name}</td>
                  <td className="py-3 px-4 text-xs">{sub.department_code} • {sub.semester_name}</td>
                  <td className="py-3 px-4">
                    <Badge variant="indigo">{sub.subject_type}</Badge> ({sub.credits} cr)
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    Int {sub.max_internal_marks} + Ext {sub.max_external_marks} (Pass {sub.passing_marks})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`Add ${activeTab.slice(0, -1)}`}>
        <form onSubmit={handleSubmit} className="space-y-3">
          {activeTab === 'departments' && (
            <>
              <input required placeholder="Code (e.g. CIVIL)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <input required placeholder="Department Name" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <input placeholder="HOD Name" value={deptForm.hodName} onChange={(e) => setDeptForm({ ...deptForm, hodName: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
            </>
          )}
          {activeTab === 'courses' && (
            <>
              <select value={courseForm.departmentId} onChange={(e) => setCourseForm({ ...courseForm, departmentId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl bg-white">
                {catalog?.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <input required placeholder="Course Code (e.g. BCA)" value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <input required placeholder="Course Name" value={courseForm.name} onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
            </>
          )}
          {activeTab === 'semesters' && (
            <>
              <select value={semForm.courseId} onChange={(e) => setSemForm({ ...semForm, courseId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl bg-white">
                {catalog?.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input required type="number" placeholder="Semester Number" value={semForm.semesterNumber} onChange={(e) => setSemForm({ ...semForm, semesterNumber: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <input required placeholder="Name (e.g. Semester 6)" value={semForm.name} onChange={(e) => setSemForm({ ...semForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <input required placeholder="Academic Year (e.g. 2026-27)" value={semForm.academicYear} onChange={(e) => setSemForm({ ...semForm, academicYear: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
            </>
          )}
          {activeTab === 'sections' && (
            <>
              <select value={secForm.semesterId} onChange={(e) => setSecForm({ ...secForm, semesterId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl bg-white">
                {catalog?.semesters.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.course_name})</option>)}
              </select>
              <input required placeholder="Section Name (e.g. Section C)" value={secForm.name} onChange={(e) => setSecForm({ ...secForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <input placeholder="Room Number" value={secForm.roomNumber} onChange={(e) => setSecForm({ ...secForm, roomNumber: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
            </>
          )}
          {activeTab === 'subjects' && (
            <>
              <select value={subForm.departmentId} onChange={(e) => setSubForm({ ...subForm, departmentId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl bg-white">
                {catalog?.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={subForm.semesterId} onChange={(e) => setSubForm({ ...subForm, semesterId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl bg-white">
                {catalog?.semesters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <input required placeholder="Subject Code (e.g. CS505)" value={subForm.code} onChange={(e) => setSubForm({ ...subForm, code: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <input required placeholder="Subject Name" value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
            </>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-bold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
