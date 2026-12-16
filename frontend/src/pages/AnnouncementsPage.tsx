import React, { useEffect, useState } from 'react';
import { Megaphone, Pin, Plus } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import type { AcademicCatalog, Announcement } from '../types';

export const AnnouncementsPage: React.FC = () => {
  const { user, refreshNotifications } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [catalog, setCatalog] = useState<AcademicCatalog | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    content: '',
    priority: 'IMPORTANT',
    targetRole: 'ALL',
    departmentId: '',
    semesterId: '',
    isPinned: true,
  });

  const load = async () => {
    const [list, cat] = await Promise.all([apiClient.listAnnouncements(), apiClient.getCatalog()]);
    setAnnouncements(list);
    setCatalog(cat);
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.createAnnouncement({
      ...form,
      departmentId: form.departmentId || null,
      semesterId: form.semesterId || null,
    });
    setModalOpen(false);
    setForm({ title: '', content: '', priority: 'IMPORTANT', targetRole: 'ALL', departmentId: '', semesterId: '', isPinned: true });
    await load();
    await refreshNotifications();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Announcements & Circulars</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Official college notices targeted by role, department, and semester.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" /> Publish Announcement
          </button>
        )}
      </div>

      <div className="space-y-4">
        {announcements.map((a) => (
          <div key={a.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#2563EB]" />
                <h3 className="text-base font-bold text-[#0F172A]">{a.title}</h3>
                {a.is_pinned === 1 && (
                  <Badge variant="indigo">
                    <Pin className="w-3 h-3" /> Pinned
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={a.priority === 'URGENT' ? 'red' : a.priority === 'IMPORTANT' ? 'amber' : 'blue'}>
                  {a.priority}
                </Badge>
                <Badge variant="slate">Target: {a.target_role}</Badge>
              </div>
            </div>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">{a.content}</p>
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-400">
              <span>
                Published by {a.author_name || 'Administration'}
                {a.department_name ? ` • ${a.department_name}` : ''}
                {a.semester_name ? ` • ${a.semester_name}` : ''}
              </span>
              <span>{new Date(a.created_at).toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Publish New Announcement">
        <form onSubmit={handlePublish} className="space-y-3">
          <input
            required
            placeholder="Announcement Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 text-sm border rounded-xl"
          />
          <textarea
            required
            rows={4}
            placeholder="Announcement details..."
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            className="w-full px-3 py-2 text-sm border rounded-xl"
          />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })} className="px-3 py-2 text-sm border rounded-xl bg-white">
              <option value="ALL">All Students & Faculty</option>
              <option value="STUDENT">Students Only</option>
              <option value="FACULTY">Faculty Only</option>
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="px-3 py-2 text-sm border rounded-xl bg-white">
              <option value="NORMAL">NORMAL</option>
              <option value="IMPORTANT">IMPORTANT</option>
              <option value="URGENT">URGENT</option>
            </select>
            <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="px-3 py-2 text-sm border rounded-xl bg-white">
              <option value="">All Departments</option>
              {catalog?.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })} className="px-3 py-2 text-sm border rounded-xl bg-white">
              <option value="">All Semesters</option>
              {catalog?.semesters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-1">
            <input type="checkbox" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} />
            Pin announcement to top
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-bold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">Publish</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
