import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { exportToCsv, triggerPdfPrint } from '../services/exportUtils';
import { HorizontalBarChart, VerticalBarChart } from '../components/Charts';

export const ReportsPage: React.FC = () => {
  const [reports, setReports] = useState<{
    departmentDistribution: any[];
    subjectAttendance: any[];
    examPerformance: any[];
    facultyWorkload: any[];
  } | null>(null);

  useEffect(() => {
    apiClient.getAdminReports().then(setReports);
  }, []);

  if (!reports) {
    return <div className="py-10 text-center text-sm text-slate-500">Generating reports...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Reports & Institutional Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Department counts, attendance trends, examination pass rates, and faculty workload exports.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => exportToCsv('exam_performance_report.csv', reports.examPerformance)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            type="button"
            onClick={triggerPdfPrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
          >
            <Printer className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VerticalBarChart
          title="Department-wise Student Count"
          data={reports.departmentDistribution.map((d) => ({
            label: d.code,
            value: Number(d.student_count || 0),
          }))}
        />
        <HorizontalBarChart
          title="Subject-wise Attendance Rate (%)"
          data={reports.subjectAttendance.map((s) => {
            const total = Number(s.total_records || 0);
            const attended = Number(s.attended_count || 0);
            return {
              label: `${s.code} — ${s.name}`,
              value: total > 0 ? Math.round((attended / total) * 100) : 0,
              helper: `${attended}/${total}`,
            };
          })}
          thresholdWarn={75}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0F172A]">Faculty Workload Report</h2>
          <button
            type="button"
            onClick={() => exportToCsv('faculty_workload.csv', reports.facultyWorkload)}
            className="text-xs font-semibold text-[#2563EB] hover:underline no-print"
          >
            Download CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Faculty Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Assigned Subjects</th>
                <th className="py-3 px-4">Weekly Lectures</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.facultyWorkload.map((f) => (
                <tr key={f.employee_code}>
                  <td className="py-3 px-4 font-mono text-xs font-bold text-[#4F46E5]">{f.employee_code}</td>
                  <td className="py-3 px-4 font-semibold">{f.faculty_name}</td>
                  <td className="py-3 px-4 text-xs">{f.department_code}</td>
                  <td className="py-3 px-4 text-xs font-bold">{f.assigned_subjects}</td>
                  <td className="py-3 px-4 text-xs font-bold">{f.weekly_lectures}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
