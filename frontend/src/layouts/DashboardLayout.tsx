import React, { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Search,
  Settings,
  UserCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/Badge';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const DashboardLayout: React.FC = () => {
  const { user, logout, connectionMode, notifications, unreadCount, markNotificationRead, searchQuery, setSearchQuery } =
    useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const navItems = useMemo<NavItem[]>(() => {
    if (!user) return [];
    if (user.role === 'ADMIN') {
      return [
        { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
        { label: 'Student Management', to: '/students', icon: GraduationCap },
        { label: 'Faculty Management', to: '/faculty', icon: Users },
        { label: 'Department Management', to: '/academics?tab=departments', icon: Building2 },
        { label: 'Course Management', to: '/academics?tab=courses', icon: Layers },
        { label: 'Subject Management', to: '/academics?tab=subjects', icon: BookOpen },
        { label: 'Attendance Management', to: '/attendance', icon: MapPin },
        { label: 'Marks Management', to: '/marks', icon: Award },
        { label: 'Timetable Management', to: '/timetable', icon: Calendar },
        { label: 'Examination Management', to: '/marks?tab=exams', icon: ClipboardCheck },
        { label: 'Reports', to: '/reports', icon: BarChart3 },
        { label: 'Announcements', to: '/announcements', icon: Megaphone },
        { label: 'Settings', to: '/settings', icon: Settings },
      ];
    }
    if (user.role === 'FACULTY') {
      return [
        { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
        { label: 'My Profile', to: '/profile', icon: UserCircle },
        { label: 'My Classes', to: '/faculty-classes', icon: Layers },
        { label: 'My Subjects', to: '/academics?tab=subjects', icon: BookOpen },
        { label: 'Attendance', to: '/attendance', icon: MapPin },
        { label: 'Marks Entry', to: '/marks', icon: FileSpreadsheet },
        { label: 'Timetable', to: '/timetable', icon: Calendar },
        { label: 'Student List', to: '/students', icon: UserCheck },
        { label: 'Announcements', to: '/announcements', icon: Megaphone },
      ];
    }
    return [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'My Profile', to: '/profile', icon: UserCircle },
      { label: 'Attendance', to: '/attendance', icon: MapPin },
      { label: 'Marks & Results', to: '/marks', icon: Award },
      { label: 'Timetable', to: '/timetable', icon: Calendar },
      { label: 'Examination', to: '/marks?tab=exams', icon: ClipboardCheck },
      { label: 'Announcements', to: '/announcements', icon: Megaphone },
      { label: 'Notifications', to: '/notifications', icon: Bell },
    ];
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      <div className="px-5 py-5 border-b border-slate-100 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] flex items-center justify-center text-white font-extrabold shadow-sm">
            SA
          </div>
          <div>
            <p className="text-sm font-extrabold text-[#0F172A] leading-tight">Student AMS</p>
            <p className="text-[11px] text-slate-500 font-medium">Academic Suite</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const basePath = item.to.split('?')[0];
          return (
            <NavLink
              key={item.label}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => {
                const active = isActive && window.location.pathname === basePath && (!item.to.includes('?') || window.location.pathname + window.location.search === item.to);
                return `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-blue-50 text-[#2563EB] font-semibold shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                }`;
              }}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#DC2626] hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 no-print sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students, subjects, roll numbers..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              <Badge variant={connectionMode === 'LIVE_MYSQL' ? 'green' : 'indigo'}>
                {connectionMode === 'LIVE_MYSQL' ? 'MySQL Live API' : 'Demo Mode (Local)'}
              </Badge>
            </div>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => markNotificationRead('all')}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => markNotificationRead(n.id)}
                          className={`p-3.5 cursor-pointer hover:bg-slate-50 ${
                            n.is_read === 0 ? 'bg-blue-50/40' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#0F172A]">{n.title}</p>
                            {n.is_read === 0 && <span className="w-2 h-2 rounded-full bg-[#2563EB]" />}
                          </div>
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block text-center py-2.5 text-xs font-semibold text-[#2563EB] bg-slate-50 hover:bg-slate-100 border-t border-slate-100"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white text-xs font-bold flex items-center justify-center">
                  {user?.fullName
                    .split(' ')
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-[#0F172A] leading-tight">{user?.fullName}</p>
                  <p className="text-[10px] font-semibold text-[#4F46E5]">{user?.role}</p>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl z-40 py-2">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-bold text-[#0F172A] truncate">{user?.fullName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    My Profile
                  </Link>
                  {user?.role === 'ADMIN' && (
                    <Link
                      to="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Campus & Geofence Settings
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
