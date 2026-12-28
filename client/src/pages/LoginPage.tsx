import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  UserCog,
  SearchCheck,
  Terminal,
  ArrowRight,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { UserRole } from '../types';

const DEMO_ROLES: Array<{
  role: UserRole;
  title: string;
  email: string;
  access: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    role: 'ADMIN',
    title: 'CISO / Admin',
    email: 'ciso@enterprise.local',
    access: 'Full platform control: Dashboard, Policies CRUD, Tool Registry, Audit Logs & Reveal, Interceptor.',
    accent: 'border-cyan-500/40 hover:border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/25',
    icon: UserCog,
  },
  {
    role: 'ANALYST',
    title: 'Security Analyst',
    email: 'analyst@enterprise.local',
    access: 'SOC Triage: Executive Dashboard, Full Audit Log & Reveal, Incident Status updates, Read-Only Policies.',
    accent: 'border-indigo-500/40 hover:border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/25',
    icon: SearchCheck,
  },
  {
    role: 'EMPLOYEE',
    title: 'Employee',
    email: 'employee@enterprise.local',
    access: 'Safe AI Workspace: Live Prompt Interceptor Gateway and personal usage history only.',
    accent: 'border-emerald-500/40 hover:border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/25',
    icon: Terminal,
  },
];

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('ciso@enterprise.local');
  const [password, setPassword] = useState('ShadowGuard@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyRole, setBusyRole] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusyRole('FORM');
    try {
      const user = await login(email, password);
      navigate(user.role === 'EMPLOYEE' ? '/interceptor' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusyRole(null);
    }
  };

  const handleDemo = async (role: UserRole) => {
    setError(null);
    setBusyRole(role);
    try {
      const user = await demoLogin(role);
      navigate(user.role === 'EMPLOYEE' ? '/interceptor' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between">
      <div className="w-full max-w-6xl mx-auto px-4 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight">
              ShadowGuard <span className="text-cyan-600 dark:text-cyan-400">AI</span>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Shadow AI Risk Scanner &apos;26 • Entry ID: SA-FYVGX
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Toggle color scheme"
        >
          {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <main className="w-full max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Value Proposition + 1-Click Demo Role Switcher */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-900 dark:bg-cyan-950/70 dark:text-cyan-300 border border-cyan-300/60 dark:border-cyan-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              Enterprise AI Governance &amp; Real-Time DLP Gateway
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              Stop confidential data leaks before they reach Shadow AI.
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-base leading-relaxed">
              Inspect prompts in milliseconds with Regex, Luhn validation, Shannon entropy scanning,
              and semantic classification — blocking critical leaks while safely redacting PII so
              teams keep shipping fast.
            </p>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1-Click Evaluator Demo Switcher (Instant RBAC Sign-In)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {DEMO_ROLES.map((item) => {
                const Icon = item.icon;
                const isBusy = busyRole === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    disabled={busyRole !== null}
                    onClick={() => handleDemo(item.role)}
                    className={`text-left p-4 rounded-xl border transition-all group ${item.accent} disabled:opacity-60`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/80 shadow-sm">
                        <Icon className="w-4 h-4 text-slate-800 dark:text-slate-100" />
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-slate-900 dark:group-hover:text-white transition-all" />
                    </div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white">
                      {isBusy ? 'Signing in...' : item.title}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.email}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                      {item.access}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Standard Credentials Sign-In Card */}
        <div className="lg:col-span-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-black/30 p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-6">
              <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
                <Lock className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Enterprise Console Sign-In</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  JWT-authenticated role-based session
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-lg text-sm bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Work Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="ciso@enterprise.local"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busyRole !== null}
                className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-md shadow-cyan-500/20 transition-all disabled:opacity-60"
              >
                {busyRole === 'FORM' ? 'Authenticating...' : 'Sign In to ShadowGuard AI'}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div className="font-semibold text-slate-700 dark:text-slate-300">
                Demo Password (all 3 accounts):
              </div>
              <code className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-slate-800 dark:text-slate-200">
                ShadowGuard@2026
              </code>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-4 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
        ShadowGuard AI • Built for Shadow AI Risk Scanner &apos;26 • Submission Entry ID: SA-FYVGX
      </footer>
    </div>
  );
}
