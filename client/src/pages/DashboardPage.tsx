import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  ShieldAlert,
  Activity,
  ShieldCheck,
  Radar,
  TrendingUp,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { DashboardMetrics } from '../types';
import { SeverityBadge, VerdictBadge, IncidentStatusBadge } from '../components/RiskBadge';

const PIE_COLORS = ['#f43f5e', '#f59e0b', '#06b6d4', '#6366f1', '#10b981', '#ec4899'];

function RiskGauge({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 44;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75 ? '#f43f5e' : clamped >= 50 ? '#f59e0b' : clamped >= 30 ? '#0ea5e9' : '#10b981';
  const label =
    clamped >= 75 ? 'High Exposure' : clamped >= 50 ? 'Elevated' : clamped >= 30 ? 'Guarded' : 'Low Risk';

  return (
    <div className="flex items-center gap-3 min-w-0 w-full">
      <div className="relative w-20 h-12 flex items-end justify-center shrink-0">
        <svg viewBox="0 0 110 60" className="w-20 h-12 overflow-visible" aria-hidden="true">
          <path
            d="M 11 54 A 44 44 0 0 1 99 54"
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <path
            d="M 11 54 A 44 44 0 0 1 99 54"
            fill="none"
            stroke={strokeColor}
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
        </svg>
        <div className="absolute bottom-0 text-center">
          <div className="text-lg font-extrabold font-mono leading-none">{clamped}</div>
        </div>
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
          Enterprise Risk
        </div>
        <div className="text-sm font-bold mt-0.5 truncate" style={{ color: strokeColor }}>
          {label}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">0–100 index</div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<DashboardMetrics>('/api/dashboard/metrics');
      setMetrics(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  if (loading && !metrics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-32 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70"
          />
        ))}
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
        {error || 'Unable to load dashboard metrics.'}
      </div>
    );
  }

  const { kpis, timeSeries30Days, departmentRisk, categoryBreakdown, complianceScorecards, recentAlerts } =
    metrics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Executive Governance Dashboard</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Real-time Shadow AI posture, prevented data exfiltration metrics, and regulatory compliance readiness.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/interceptor"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-sm"
          >
            Test Live Interceptor <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={loadMetrics}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="xl:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex items-center">
          <RiskGauge score={kpis.enterpriseRiskScore} />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Prompts Monitored</span>
            <Activity className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="text-3xl font-extrabold font-mono mt-2">{kpis.totalPromptsMonitored}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {kpis.allowedCount} clean • {kpis.redactedCount} redacted • {kpis.blockedCount} blocked
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Sensitive Leaks Prevented</span>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-3xl font-extrabold font-mono mt-2 text-rose-600 dark:text-rose-400">
            {kpis.sensitiveLeaksPrevented}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {kpis.openIncidents} open / investigating incident(s)
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Shadow AI Tools Detected</span>
            <Radar className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-extrabold font-mono mt-2 text-amber-600 dark:text-amber-400">
            {kpis.shadowAiToolsDetected}
            <span className="text-sm font-normal text-slate-400"> / {kpis.totalAiTools}</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {kpis.activePolicies} active governance policies
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Safe AI Adoption Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold font-mono mt-2 text-emerald-600 dark:text-emerald-400">
            {kpis.safeAiAdoptionRate}%
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Enabled safely via Allow + Redact
          </div>
        </div>
      </div>

      {/* Charts Row 1: Time Series + Category Donut */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold">Safe vs. Blocked vs. Redacted Prompts (Last 30 Days)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily outbound AI prompt verdicts enforced by ShadowGuard DLP Gateway
              </p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeries30Days} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradAllowed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradRedacted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradBlocked" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={4} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="allowed"
                  name="Safe / Allowed"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#gradAllowed)"
                />
                <Area
                  type="monotone"
                  dataKey="redacted"
                  name="Redacted & Allowed"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fill="url(#gradRedacted)"
                />
                <Area
                  type="monotone"
                  dataKey="blocked"
                  name="Blocked Leaks"
                  stroke="#f43f5e"
                  strokeWidth={2}
                  fill="url(#gradBlocked)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-bold">Top Detected Sensitive Data Categories</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Breakdown across secrets, PII, source code, and financials
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {categoryBreakdown.map((entry, index) => (
                    <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Department Risk Bar Chart + Compliance Readiness Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-bold">Department Risk Breakdown</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Average risk score and prevented exfiltration volume across business units
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentRisk} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="avgRiskScore" name="Avg Risk Score" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="blocked" name="Blocked Leaks" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="redacted" name="Redacted Prompts" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Compliance Readiness Panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Compliance Readiness Panel
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dynamic regulatory alignment mapped to active policies and intercepted violations
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {complianceScorecards.map((fw) => (
              <div
                key={fw.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm">{fw.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {fw.fullName}
                    </div>
                  </div>
                  <div
                    className={`text-xl font-extrabold font-mono ${
                      fw.score >= 85
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : fw.score >= 70
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {fw.score}%
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      fw.score >= 85
                        ? 'bg-emerald-500'
                        : fw.score >= 70
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${fw.score}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    {fw.status === 'COMPLIANT' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                    )}
                    {fw.mitigated} mitigated
                  </span>
                  <span>{fw.openViolations} open</span>
                  <span>{fw.activePolicies} policy</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent High-Risk Interceptions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Recent Prevented Data Leaks</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Latest blocked and redacted prompts across all departments (masked by default)
            </p>
          </div>
          <Link
            to="/audit-logs"
            className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
          >
            Open Full Audit Log →
          </Link>
        </div>
        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Recent prevented leaks">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/80 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">AI Tool</th>
                <th className="px-4 py-3">Verdict</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Masked Evidence</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {recentAlerts.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 text-xs font-mono text-slate-500 whitespace-nowrap">
                    {new Date(item.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">{item.department}</td>
                  <td className="px-4 py-3 text-xs font-medium">{item.toolName}</td>
                  <td className="px-4 py-3">
                    <VerdictBadge verdict={item.verdict} />
                  </td>
                  <td className="px-4 py-3">
                    <SeverityBadge severity={item.severity} />
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-slate-600 dark:text-slate-300 max-w-md truncate">
                    {item.maskedSnippet}
                  </td>
                  <td className="px-4 py-3">
                    <IncidentStatusBadge status={item.incidentStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
