import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/Badge';

export const NotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Notifications Center</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Attendance alerts, published exam results, timetable updates, and campus notices.
          </p>
        </div>
        <button
          type="button"
          onClick={() => markNotificationRead('all')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#2563EB] hover:bg-blue-50"
        >
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-sm">
        {notifications.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">You are all caught up!</div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`p-5 flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                n.is_read === 0 ? 'bg-blue-50/40' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-blue-50 text-[#2563EB] mt-0.5">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-[#0F172A]">{n.title}</p>
                    <Badge variant={n.category === 'ATTENDANCE' ? 'amber' : n.category === 'MARKS' ? 'green' : 'blue'}>
                      {n.category}
                    </Badge>
                    {n.is_read === 0 && <Badge variant="red">New</Badge>}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                </div>
              </div>
              <span className="text-[11px] text-slate-400 shrink-0">
                {new Date(n.created_at).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
