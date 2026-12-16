import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Printer,
  Send,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportToCsv, triggerPdfPrint } from '../services/exportUtils';
import { Badge } from '../components/Badge';
import { HorizontalBarChart } from '../components/Charts';
import { Modal } from '../components/Modal';
import type { AcademicCatalog, Examination, MarkRecord, StudentRecord } from '../types';

export const MarksPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isFaculty = user?.role === 'FACULTY';
  const isStudent = user?.role === 'STUDENT';
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'exams' ? 'exams' : 'marks';

  const [catalog, setCatalog] = useState<AcademicCatalog | null>(null);
  const [exams, setExams] = useState<Examination[]>([]);
  const [marks, setMarks] = useState<MarkRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Faculty marks entry filters
  const [selectedExamId, setSelectedExamId] = useState<string>('2');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('1');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('1');
  const [draftScores, setDraftScores] = useState<
    Record<number, { internal: string; external: string; absent: boolean; remarks: string }>
  >({});

  // Admin create exam modal
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [examForm, setExamForm] = useState({
    name: '',
    examType: 'FINAL',
    departmentId: '1',
    semesterId: '1',
    academicYear: '2026-27',
    examDate: new Date().toISOString().slice(0, 10),
    maxInternalMarks: '40',
    maxExternalMarks: '60',
    passingMarks: '40',
  });

  // Admin edit mark modal
  const [editTarget, setEditTarget] = useState<MarkRecord | null>(null);
  const [editInternal, setEditInternal] = useState('');
  const [editExternal, setEditExternal] = useState('');
  const [editReason, setEditReason] = useState('');

  const loadData = useCallback(async () => {
    const [cat, exList] = await Promise.all([apiClient.getCatalog(), apiClient.listExaminations()]);
    setCatalog(cat);
    setExams(exList);

    if (isStudent && user?.studentId) {
      const stMarks = await apiClient.getStudentMarks(user.studentId);
      setMarks(stMarks);
    } else {
      const [allMarks, stList] = await Promise.all([apiClient.listMarks(), apiClient.listStudents()]);
      setMarks(allMarks);
      setStudents(stList);
    }
  }, [isStudent, user?.studentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const cohortStudents = useMemo(
    () => students.filter((s) => String(s.section_id) === selectedSectionId && s.status === 'ACTIVE'),
    [students, selectedSectionId]
  );

  // Sync draft scores when exam/subject/section changes
  useEffect(() => {
    if (!isFaculty && !isAdmin) return;
    const next: Record<number, { internal: string; external: string; absent: boolean; remarks: string }> = {};
    for (const st of cohortStudents) {
      const existing = marks.find(
        (m) =>
          String(m.examination_id) === selectedExamId &&
          String(m.subject_id) === selectedSubjectId &&
          m.student_id === st.id
      );
      next[st.id] = {
        internal: existing ? String(existing.internal_marks) : '0',
        external: existing ? String(existing.external_marks) : '0',
        absent: existing ? existing.result_status === 'ABSENT' : false,
        remarks: existing?.remarks || '',
      };
    }
    setDraftScores(next);
  }, [cohortStudents, marks, selectedExamId, selectedSubjectId, isFaculty, isAdmin]);

  const handleSaveFacultyMarks = async (submitForApproval: boolean) => {
    setFeedback(null);
    try {
      const entries = cohortStudents.map((st) => {
        const sc = draftScores[st.id] || { internal: '0', external: '0', absent: false, remarks: '' };
        return {
          examinationId: Number(selectedExamId),
          studentId: st.id,
          subjectId: Number(selectedSubjectId),
          internalMarks: Number(sc.internal || 0),
          externalMarks: Number(sc.external || 0),
          isAbsent: sc.absent,
          remarks: sc.remarks,
        };
      });
      await apiClient.upsertMarks(entries, submitForApproval);
      setFeedback({
        type: 'ok',
        text: submitForApproval
          ? 'Marks submitted to Admin for approval.'
          : 'Draft marks saved successfully.',
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.createExamination(examForm);
      setExamModalOpen(false);
      setFeedback({ type: 'ok', text: `Created examination "${examForm.name}".` });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const handlePublishResults = async (examId: number) => {
    try {
      await apiClient.publishExaminationResults(examId);
      setFeedback({ type: 'ok', text: 'Examination results published and students notified.' });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const handleAdminEditMark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      await apiClient.updateMarkById(editTarget.id, {
        internalMarks: Number(editInternal),
        externalMarks: Number(editExternal),
        reason: editReason,
      });
      setEditTarget(null);
      setFeedback({ type: 'ok', text: 'Mark updated with audit trail.' });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const studentOverallPct = useMemo(() => {
    if (!marks.length) return 0;
    return Math.round((marks.reduce((acc, m) => acc + Number(m.percentage), 0) / marks.length) * 10) / 10;
  }, [marks]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            {isStudent ? 'Marks, Grades & Examinations' : 'Marks & Examination Management'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isStudent
              ? 'View published internal/external scores, grades, pass/fail status, and downloadable mark sheets.'
              : 'Manage assessments, enter subject marks, submit for approval, and publish verified results.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'marks_sheet.csv',
                marks.map((m) => ({
                  Exam: m.examination_name,
                  RollNumber: m.roll_number,
                  Student: m.student_name,
                  Subject: `${m.subject_code} - ${m.subject_name}`,
                  Internal: m.internal_marks,
                  External: m.external_marks,
                  Total: m.total_marks,
                  MaxMarks: m.max_marks,
                  Percentage: m.percentage,
                  Grade: m.grade,
                  Result: m.result_status,
                }))
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>

          {isStudent && (
            <button
              type="button"
              onClick={triggerPdfPrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
            >
              <Printer className="w-4 h-4" /> Print / Save Mark Sheet PDF
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setExamModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" /> Create Examination
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200 pb-3 no-print">
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'marks' })}
          className={`px-4 py-2 rounded-xl text-xs font-bold ${
            activeTab === 'marks' ? 'bg-[#2563EB] text-white' : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          {isFaculty ? 'Marks Entry & Records' : 'Marks & Results'}
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'exams' })}
          className={`px-4 py-2 rounded-xl text-xs font-bold ${
            activeTab === 'exams' ? 'bg-[#2563EB] text-white' : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          Examinations Schedule ({exams.length})
        </button>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-[#16A34A]'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* EXAMINATIONS TAB */}
      {activeTab === 'exams' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map((ex) => (
            <div key={ex.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="indigo">{ex.exam_type}</Badge>
                  <Badge variant={ex.status === 'PUBLISHED' ? 'green' : 'amber'}>{ex.status}</Badge>
                </div>
                <h3 className="text-base font-bold text-[#0F172A] mt-2">{ex.name}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {ex.department_code} • {ex.semester_name} • Academic Year {ex.academic_year}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-2.5 text-xs">
                  <div>
                    <p className="text-slate-400 text-[10px] font-bold uppercase">Max Int</p>
                    <p className="font-bold">{ex.max_internal_marks}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[10px] font-bold uppercase">Max Ext</p>
                    <p className="font-bold">{ex.max_external_marks}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[10px] font-bold uppercase">Passing</p>
                    <p className="font-bold">{ex.passing_marks}</p>
                  </div>
                </div>
              </div>

              {isAdmin && ex.status !== 'PUBLISHED' && (
                <button
                  type="button"
                  onClick={() => handlePublishResults(ex.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-bold hover:bg-emerald-700"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve & Publish Results
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* MARKS TAB */}
      {activeTab === 'marks' && (
        <>
          {/* Faculty Interactive Marks Entry Grid */}
          {(isFaculty || isAdmin) && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#0F172A]">Enter / Update Class Marks</h2>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedExamId}
                    onChange={(e) => setSelectedExamId(e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-xl bg-white"
                  >
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.id}>{ex.name}</option>
                    ))}
                  </select>
                  <select
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-xl bg-white"
                  >
                    {catalog?.subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>
                    ))}
                  </select>
                  <select
                    value={selectedSectionId}
                    onChange={(e) => setSelectedSectionId(e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-xl bg-white"
                  >
                    {catalog?.sections.map((sec) => (
                      <option key={sec.id} value={sec.id}>{sec.semester_name} — {sec.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3">Roll No.</th>
                      <th className="py-2.5 px-3">Student</th>
                      <th className="py-2.5 px-3">Internal</th>
                      <th className="py-2.5 px-3">External</th>
                      <th className="py-2.5 px-3">Absent</th>
                      <th className="py-2.5 px-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cohortStudents.map((st) => {
                      const sc = draftScores[st.id] || { internal: '0', external: '0', absent: false, remarks: '' };
                      return (
                        <tr key={st.id}>
                          <td className="py-2.5 px-3 font-mono text-xs font-bold text-[#2563EB]">{st.roll_number}</td>
                          <td className="py-2.5 px-3 text-xs font-semibold">{st.full_name}</td>
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              min={0}
                              max={50}
                              disabled={sc.absent}
                              value={sc.internal}
                              onChange={(e) =>
                                setDraftScores({
                                  ...draftScores,
                                  [st.id]: { ...sc, internal: e.target.value },
                                })
                              }
                              className="w-20 px-2.5 py-1 text-xs border border-slate-200 rounded-lg"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              disabled={sc.absent}
                              value={sc.external}
                              onChange={(e) =>
                                setDraftScores({
                                  ...draftScores,
                                  [st.id]: { ...sc, external: e.target.value },
                                })
                              }
                              className="w-20 px-2.5 py-1 text-xs border border-slate-200 rounded-lg"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={sc.absent}
                              onChange={(e) =>
                                setDraftScores({
                                  ...draftScores,
                                  [st.id]: { ...sc, absent: e.target.checked },
                                })
                              }
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              value={sc.remarks}
                              onChange={(e) =>
                                setDraftScores({
                                  ...draftScores,
                                  [st.id]: { ...sc, remarks: e.target.value },
                                })
                              }
                              placeholder="Optional note"
                              className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-lg"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleSaveFacultyMarks(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveFacultyMarks(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-bold hover:bg-indigo-700"
                >
                  <Send className="w-3.5 h-3.5" /> Submit to Admin for Approval
                </button>
              </div>
            </div>
          )}

          {/* Student Performance Chart */}
          {isStudent && marks.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <HorizontalBarChart
                  title="Subject-wise Performance (%)"
                  data={marks.map((m) => ({
                    label: `${m.subject_code} — ${m.subject_name}`,
                    value: Number(m.percentage),
                    helper: `Grade ${m.grade}`,
                  }))}
                  thresholdWarn={40}
                />
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-center">
                <div className="flex items-center gap-2 text-[#4F46E5] mb-2">
                  <Award className="w-5 h-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">Cumulative Score</span>
                </div>
                <p className="text-4xl font-extrabold text-[#0F172A]">{studentOverallPct}%</p>
                <p className="text-xs text-slate-500 mt-1">
                  Across {marks.length} published subject evaluations
                </p>
              </div>
            </div>
          )}

          {/* Marks & Mark Sheet Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  {isStudent ? 'Official Statement of Marks' : 'Submitted & Published Marks'}
                </h2>
                {isStudent && (
                  <p className="text-xs text-slate-500">
                    {user?.fullName} • Roll No: {user?.rollNumber}
                  </p>
                )}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Examination</th>
                    {!isStudent && <th className="py-3 px-4">Student</th>}
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Internal</th>
                    <th className="py-3 px-4">External</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Grade</th>
                    <th className="py-3 px-4">Result</th>
                    {!isStudent && <th className="py-3 px-4">Approval</th>}
                    {isAdmin && <th className="py-3 px-4 text-right">Edit</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {marks.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-xs text-slate-500">
                        No marks published yet.
                      </td>
                    </tr>
                  ) : (
                    marks.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 text-xs font-medium">{m.examination_name}</td>
                        {!isStudent && (
                          <td className="py-3 px-4">
                            <p className="text-xs font-bold">{m.student_name}</p>
                            <p className="text-[11px] font-mono text-slate-500">{m.roll_number}</p>
                          </td>
                        )}
                        <td className="py-3 px-4 text-xs">
                          <span className="font-bold">{m.subject_code}</span> — {m.subject_name}
                        </td>
                        <td className="py-3 px-4 text-xs">{m.internal_marks}</td>
                        <td className="py-3 px-4 text-xs">{m.external_marks}</td>
                        <td className="py-3 px-4 text-xs font-bold">
                          {m.total_marks}/{m.max_marks} ({m.percentage}%)
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="indigo">{m.grade}</Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={m.result_status === 'PASS' ? 'green' : 'red'}>
                            {m.result_status}
                          </Badge>
                        </td>
                        {!isStudent && (
                          <td className="py-3 px-4">
                            <Badge variant={m.approval_status === 'PUBLISHED' ? 'green' : 'amber'}>
                              {m.approval_status}
                            </Badge>
                          </td>
                        )}
                        {isAdmin && (
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setEditTarget(m);
                                setEditInternal(String(m.internal_marks));
                                setEditExternal(String(m.external_marks));
                                setEditReason('');
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#2563EB] hover:bg-blue-50"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Admin Create Examination Modal */}
      <Modal open={examModalOpen} onClose={() => setExamModalOpen(false)} title="Create Examination">
        <form onSubmit={handleCreateExam} className="space-y-3">
          <input
            required
            placeholder="Examination Name (e.g. Internal Assessment II)"
            value={examForm.name}
            onChange={(e) => setExamForm({ ...examForm, name: e.target.value })}
            className="w-full px-3 py-2 text-sm border rounded-xl"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={examForm.examType}
              onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
              className="px-3 py-2 text-sm border rounded-xl bg-white"
            >
              <option value="INTERNAL">INTERNAL</option>
              <option value="MIDTERM">MIDTERM</option>
              <option value="FINAL">FINAL</option>
              <option value="PRACTICAL">PRACTICAL</option>
            </select>
            <input
              type="date"
              value={examForm.examDate}
              onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })}
              className="px-3 py-2 text-sm border rounded-xl"
            />
            <input
              type="number"
              placeholder="Max Internal"
              value={examForm.maxInternalMarks}
              onChange={(e) => setExamForm({ ...examForm, maxInternalMarks: e.target.value })}
              className="px-3 py-2 text-sm border rounded-xl"
            />
            <input
              type="number"
              placeholder="Max External"
              value={examForm.maxExternalMarks}
              onChange={(e) => setExamForm({ ...examForm, maxExternalMarks: e.target.value })}
              className="px-3 py-2 text-sm border rounded-xl"
            />
          </div>
          <input
            type="number"
            placeholder="Passing Marks"
            value={examForm.passingMarks}
            onChange={(e) => setExamForm({ ...examForm, passingMarks: e.target.value })}
            className="w-full px-3 py-2 text-sm border rounded-xl"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setExamModalOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-bold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">Create</button>
          </div>
        </form>
      </Modal>

      {/* Admin Edit Mark with Audit Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit Marks: ${editTarget?.student_name || ''}`}
        subtitle={editTarget?.subject_name}
      >
        <form onSubmit={handleAdminEditMark} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Internal Marks</label>
              <input type="number" required value={editInternal} onChange={(e) => setEditInternal(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">External Marks</label>
              <input type="number" required value={editExternal} onChange={(e) => setEditExternal(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Audit Reason</label>
            <input required placeholder="e.g. Re-evaluation approved" value={editReason} onChange={(e) => setEditReason(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-xl" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditTarget(null)} className="px-4 py-2 rounded-xl border text-xs font-bold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">Save & Log</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
