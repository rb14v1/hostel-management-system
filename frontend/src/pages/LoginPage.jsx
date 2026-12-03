import { useState } from 'react';
import { Building2, ShieldCheck, KeyRound, ArrowRight, Sparkles } from 'lucide-react';
import { api } from '../api/client';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    email: 'admin@havendesk.edu',
    password: 'admin123',
    desc: 'Full system control & billing',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    label: 'Warden',
    email: 'warden@havendesk.edu',
    password: 'warden123',
    desc: 'Rooms, visitors & maintenance',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    label: 'Student',
    email: 'student@havendesk.edu',
    password: 'student123',
    desc: 'View fees, notices & tickets',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
];

export default function LoginPage({ onLoginSuccess }) {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('admin@havendesk.edu');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { full_name: fullName, email, password, role: 'student' };
      const data = await api.post(endpoint, body);
      onLoginSuccess(data);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  async function quickSignIn(account) {
    setError('');
    setEmail(account.email);
    setPassword(account.password);
    setLoading(true);
    try {
      const data = await api.post('/auth/login', {
        email: account.email,
        password: account.password,
      });
      onLoginSuccess(data);
    } catch (err) {
      setError(err.message || 'Quick login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left Architectural Brand Panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-500/30">
            <Building2 className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight">HavenDesk</span>
            <p className="text-xs text-slate-400">Campus Residential Operations</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Python FastAPI + React + MongoDB
          </div>
          <h1 className="mt-5 font-display text-4xl leading-tight font-extrabold tracking-tight text-white">
            Modern hostel operations, streamlined in one workspace.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Manage room allocations, resident check-ins, automated monthly rent billing,
            maintenance workflows, and gate visitor logs with real-time MongoDB synchronization.
          </p>

          <div className="mt-10 grid grid-cols-3 gap-4">
            {[
              { label: 'Bed Allocation', val: 'Real-Time Sync' },
              { label: 'Fee Billing', val: '1-Click Invoices' },
              { label: 'Access Control', val: 'Role-Based' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 backdrop-blur-xs"
              >
                <p className="text-xs text-slate-400">{item.label}</p>
                <p className="mt-1 font-display text-sm font-semibold text-white">{item.val}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>Secured with JWT authentication &amp; bcrypt password hashing</span>
        </div>
      </div>

      {/* Right Login Card */}
      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-bold text-slate-900">HavenDesk HMS</span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {mode === 'login' ? 'Welcome back' : 'Create resident account'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Sign in to access your hostel management portal.'
                : 'Register a new student portal account.'}
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Riya Sharma"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@havendesk.edu"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {loading ? 'Signing in...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                {mode === 'login'
                  ? "Don't have an account? Register as Student"
                  : 'Already have an account? Sign in'}
              </button>
            </div>

            {/* Quick Demo Login Cards */}
            <div className="mt-7 border-t border-slate-100 pt-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <KeyRound className="h-3.5 w-3.5" />
                One-Click Demo Access
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.label}
                    type="button"
                    disabled={loading}
                    onClick={() => quickSignIn(acc)}
                    className={`rounded-xl border p-2.5 text-left transition hover:shadow-xs ${acc.badge}`}
                  >
                    <p className="text-xs font-bold">{acc.label}</p>
                    <p className="mt-0.5 text-[11px] leading-tight opacity-80">{acc.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
