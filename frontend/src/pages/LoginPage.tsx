import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    name: 'Dr. Arvind Mehta',
    email: 'admin@studentams.edu',
    password: 'Password@123',
    badge: 'Full System Control',
  },
  {
    label: 'Faculty',
    name: 'Prof. Priya Sharma',
    email: 'priya.sharma@studentams.edu',
    password: 'Password@123',
    badge: 'Attendance & Marks',
  },
  {
    label: 'Student',
    name: 'Aarav Patel (CSE24A001)',
    email: 'aarav.patel@studentams.edu',
    password: 'Password@123',
    badge: 'GPS Check-in & Results',
  },
];

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('admin@studentams.edu');
  const [password, setPassword] = useState('Password@123');
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ fullName, email, password, rollNumber, phone });
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Hero Panel */}
      <div className="lg:w-1/2 bg-gradient-to-br from-[#2563EB] via-[#3B5BDB] to-[#4F46E5] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20">
            <GraduationCap className="w-6 h-6" />
            <span className="font-bold tracking-tight">Student AMS</span>
          </div>

          <h1 className="mt-10 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Student Academic Management System
          </h1>
          <p className="mt-4 text-blue-100 text-base max-w-lg leading-relaxed">
            Unified academic operations for colleges and universities — featuring GPS geofenced
            attendance verification, marks & grade computation, conflict-free timetables, and real-time analytics.
          </p>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <MapPin className="w-5 h-5 text-blue-200 mb-2" />
              <p className="text-sm font-bold">GPS Campus Geofencing</p>
              <p className="text-xs text-blue-100 mt-1">
                Server-validated Haversine radius checks with anti-spoofing and audit logs.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <Award className="w-5 h-5 text-blue-200 mb-2" />
              <p className="text-sm font-bold">Marks & Mark Sheets</p>
              <p className="text-xs text-blue-100 mt-1">
                Approval workflows, configurable grading rules, and printable transcripts.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <ShieldCheck className="w-5 h-5 text-blue-200 mb-2" />
              <p className="text-sm font-bold">Role-Based Security</p>
              <p className="text-xs text-blue-100 mt-1">
                Strict JWT separation for Admin, Faculty, and Student portals.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <CheckCircle2 className="w-5 h-5 text-blue-200 mb-2" />
              <p className="text-sm font-bold">MySQL + Instant Demo</p>
              <p className="text-xs text-blue-100 mt-1">
                Connects to student_ams_db or launches seamlessly with realistic demo records.
              </p>
            </div>
          </div>
        </div>

        <p className="mt-8 text-xs text-blue-100/80">
          Academic Year 2026–27 • Multi-Role Campus ERP
        </p>
      </div>

      {/* Right Auth Card */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl p-7 sm:p-9">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-[#0F172A]">
                {mode === 'login' ? 'Sign in to Portal' : 'Student Registration'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {mode === 'login'
                  ? 'Access your Admin, Faculty, or Student workspace'
                  : 'Create your student academic account'}
              </p>
            </div>
          </div>

          <div className="flex rounded-xl bg-slate-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                mode === 'login' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                mode === 'register' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-slate-600'
              }`}
            >
              Student Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#DC2626]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Riya Verma"
                      className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Roll Number</label>
                    <input
                      type="text"
                      required
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      placeholder="CSE24A010"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91-98..."
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Institutional Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@studentams.edu"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white text-sm font-bold shadow-sm hover:opacity-95 disabled:opacity-60 transition-all"
            >
              {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In to Dashboard' : 'Create Student Account'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-7 pt-6 border-t border-slate-100">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                Quick Demo Accounts (Password: Password@123)
              </p>
              <div className="space-y-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.password);
                      setError(null);
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-[#2563EB] hover:bg-blue-50/40 text-left transition-all"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0F172A]">
                        {acc.label}: <span className="font-semibold text-slate-600">{acc.name}</span>
                      </p>
                      <p className="text-[11px] text-slate-500">{acc.email}</p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-[#4F46E5]">
                      {acc.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
