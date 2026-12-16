import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  Shield,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';

type PortalType = 'student' | 'admin';
type StudentAuthView = 'login' | 'create';

export const LoginPage: React.FC = () => {
  const { login, logout } = useAuth();
  const navigate = useNavigate();

  const [portal, setPortal] = useState<PortalType>('student');
  const [studentView, setStudentView] = useState<StudentAuthView>('login');

  const [email, setEmail] = useState('aarav.patel@studentams.edu');
  const [password, setPassword] = useState('Password@123');

  // Create student account fields
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const switchPortal = (next: PortalType) => {
    setPortal(next);
    setStudentView('login');
    setError(null);
    setSuccessMsg(null);
    if (next === 'admin') {
      setEmail('admin@studentams.edu');
      setPassword('Password@123');
    } else {
      setEmail('aarav.patel@studentams.edu');
      setPassword('Password@123');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const loggedUser = await login(email, password);
      if (portal === 'student' && loggedUser.role !== 'STUDENT') {
        logout();
        setError('This is an Admin/Faculty account. Please switch to the Admin Portal tab to sign in.');
        return;
      }
      if (portal === 'admin' && loggedUser.role === 'STUDENT') {
        logout();
        setError('This is a Student account. Please switch to the Student Portal tab to sign in.');
        return;
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStudentAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await apiClient.register({
        fullName,
        email,
        password,
        rollNumber,
        phone,
      });
      // Clear auto-session so the student explicitly logs in with their newly created account
      apiClient.logout();

      const createdEmail = email.trim().toLowerCase();
      setStudentView('login');
      setEmail(createdEmail);
      setPassword('');
      setConfirmPassword('');
      setFullName('');
      setRollNumber('');
      setPhone('');
      setSuccessMsg(`Student account created for ${createdEmail}! Please sign in with your password.`);
    } catch (err: any) {
      setError(err.message || 'Could not create student account.');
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
              <p className="text-sm font-bold">Separate Role Portals</p>
              <p className="text-xs text-blue-100 mt-1">
                Dedicated Admin & Student sign-in workflows with strict JWT role guards.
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

      {/* Right Two-Way Auth Card */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl p-7 sm:p-9">
          <div className="mb-5">
            <h2 className="text-2xl font-extrabold text-[#0F172A]">Choose Your Portal</h2>
            <p className="text-xs text-slate-500 mt-1">
              Select Student Login or Admin Login to access your dashboard
            </p>
          </div>

          {/* Two-Way Portal Selector */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => switchPortal('student')}
              className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                portal === 'student'
                  ? 'border-[#2563EB] bg-blue-50/70 ring-2 ring-[#2563EB]/15'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div
                className={`p-2 rounded-xl ${
                  portal === 'student' ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#0F172A]">Student</p>
                <p className="text-[11px] text-slate-500">Login or Register</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => switchPortal('admin')}
              className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                portal === 'admin'
                  ? 'border-[#4F46E5] bg-indigo-50/70 ring-2 ring-[#4F46E5]/15'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div
                className={`p-2 rounded-xl ${
                  portal === 'admin' ? 'bg-[#4F46E5] text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#0F172A]">Admin</p>
                <p className="text-[11px] text-slate-500">Admin & Faculty</p>
              </div>
            </button>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#DC2626]">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#16A34A] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* STUDENT PORTAL: LOGIN OR CREATE ACCOUNT */}
          {portal === 'student' && studentView === 'create' ? (
            <form onSubmit={handleCreateStudentAccount} className="space-y-3.5">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-sm font-bold text-[#0F172A]">Create Student Account</h3>
                <button
                  type="button"
                  onClick={() => {
                    setStudentView('login');
                    setError(null);
                  }}
                  className="text-xs font-bold text-[#2563EB] hover:underline"
                >
                  Back to Login
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Roll Number</label>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91-98..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Student Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@studentams.edu"
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white text-sm font-bold shadow-sm hover:opacity-95 disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                {loading ? 'Creating Account...' : 'Create Account & Continue to Login'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {portal === 'admin' ? 'Admin / Faculty Email' : 'Student Email'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={portal === 'admin' ? 'admin@studentams.edu' : 'aarav.patel@studentams.edu'}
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
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 px-4 rounded-xl text-white text-sm font-bold shadow-sm hover:opacity-95 disabled:opacity-60 transition-all ${
                  portal === 'admin'
                    ? 'bg-gradient-to-r from-[#4F46E5] to-[#2563EB]'
                    : 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5]'
                }`}
              >
                {loading
                  ? 'Signing In...'
                  : portal === 'admin'
                  ? 'Sign In to Admin / Faculty Portal'
                  : 'Sign In to Student Portal'}
              </button>

              {portal === 'student' ? (
                <div className="pt-2 text-center">
                  <p className="text-xs text-slate-500">
                    Don&apos;t have a student account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setStudentView('create');
                        setEmail('');
                        setPassword('');
                        setConfirmPassword('');
                        setError(null);
                        setSuccessMsg(null);
                      }}
                      className="font-bold text-[#2563EB] hover:underline"
                    >
                      Create Account
                    </button>
                  </p>
                </div>
              ) : (
                <p className="text-[11px] text-center text-slate-500 pt-1">
                  Admin &amp; Faculty accounts are managed by the institution.
                </p>
              )}

              {/* Quick Demo Account Shortcuts for the Selected Portal */}
              <div className="pt-4 border-t border-slate-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Demo {portal === 'admin' ? 'Admin & Faculty' : 'Student'} Credentials (Password@123)
                </p>
                {portal === 'student' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('aarav.patel@studentams.edu');
                      setPassword('Password@123');
                      setError(null);
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-[#2563EB] hover:bg-blue-50/40 text-left transition-all"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0F172A]">Aarav Patel (CSE24A001)</p>
                      <p className="text-[11px] text-slate-500">aarav.patel@studentams.edu</p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#2563EB]">
                      Fill Student
                    </span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('admin@studentams.edu');
                        setPassword('Password@123');
                        setError(null);
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-[#4F46E5] hover:bg-indigo-50/40 text-left transition-all"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#0F172A]">Admin — Dr. Arvind Mehta</p>
                        <p className="text-[11px] text-slate-500">admin@studentams.edu</p>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-[#4F46E5]">
                        Fill Admin
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('priya.sharma@studentams.edu');
                        setPassword('Password@123');
                        setError(null);
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-[#4F46E5] hover:bg-indigo-50/40 text-left transition-all"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#0F172A]">Faculty — Prof. Priya Sharma</p>
                        <p className="text-[11px] text-slate-500">priya.sharma@studentams.edu</p>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        Fill Faculty
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
