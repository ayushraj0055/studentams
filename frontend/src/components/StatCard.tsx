import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'blue' | 'indigo' | 'green' | 'amber' | 'red';
}

const ACCENT_MAP = {
  blue: 'bg-blue-50 text-[#2563EB] ring-blue-100',
  indigo: 'bg-indigo-50 text-[#4F46E5] ring-indigo-100',
  green: 'bg-emerald-50 text-[#16A34A] ring-emerald-100',
  amber: 'bg-amber-50 text-[#F59E0B] ring-amber-100',
  red: 'bg-red-50 text-[#DC2626] ring-red-100',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'blue',
}) => (
  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-2 text-2xl font-bold text-[#0F172A] tracking-tight">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className={`p-3 rounded-xl ring-1 ${ACCENT_MAP[accent]}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  </div>
);
