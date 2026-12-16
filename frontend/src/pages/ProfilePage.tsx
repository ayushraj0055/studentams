import React from 'react';
import { Mail, Phone, ShieldCheck, UserCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/Badge';

export const ProfilePage: React.FC = () => {
  const { user, connectionMode } = useAuth();
  if (!user) return null;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">My Academic Profile</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Account identity, institutional role, and enrollment details.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center gap-4 pb-6 border-b border-slate-100">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white text-xl font-extrabold flex items-center justify-center">
            {user.fullName
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[#0F172A]">{user.fullName}</h2>
              <Badge variant="indigo">{user.role}</Badge>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {user.rollNumber ? `Roll Number: ${user.rollNumber}` : user.employeeCode ? `Employee Code: ${user.employeeCode}` : 'System Administrator'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50">
            <Mail className="w-4 h-4 text-[#2563EB]" />
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase">Email</p>
              <p className="font-semibold text-[#0F172A]">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50">
            <Phone className="w-4 h-4 text-[#2563EB]" />
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase">Phone</p>
              <p className="font-semibold text-[#0F172A]">{user.phone || '+91-98000-00000'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50">
            <UserCircle className="w-4 h-4 text-[#4F46E5]" />
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase">Department ID</p>
              <p className="font-semibold text-[#0F172A]">{user.departmentId ? `Dept #${user.departmentId}` : 'Institution Wide'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase">Data Source</p>
              <p className="font-semibold text-[#0F172A]">
                {connectionMode === 'LIVE_MYSQL' ? 'MySQL Live REST API' : 'Local Demo Store'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
