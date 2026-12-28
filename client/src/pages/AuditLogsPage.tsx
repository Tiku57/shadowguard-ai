import { useEffect, useRef, useState } from 'react';
import {
  FileWarning,
  Search,
  Download,
  Eye,
  ShieldAlert,
  X,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { apiFetch, downloadCsv } from '../lib/api';
import { AuditLogItem, DlpFindingItem } from '../types';
import {
  IncidentStatusBadge,
  RiskScoreBar,
  SeverityBadge,
  VerdictBadge,
} from '../components/RiskBadge';
import { useAuth } from '../context/AuthContext';

interface RevealedEvidence {
  id: string;
  originalPrompt: string;
  sanitizedPrompt: string;
  findings: DlpFindingItem[];
  semanticSummary: string | null;
}

export function AuditLogsPage() {
  const { user } = useAuth();
  const canTriage = user?.role === 'ADMIN' || user?.role === 'ANALYST';

  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [verdict, setVerdict] = useState('ALL');
  const [severity, setSeverity] = useState('ALL');
  const [department, setDepartment] = useState('ALL');
  const [incidentStatus, setIncidentStatus] = useState('ALL');

  const [exporting, setExporting] = useState(false);
  const [revealingId, setRevealingId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<RevealedEvidence | null>(null);
  const [error, setError] = useState<string | null>(null);

  const revealDialogRef = useRef<HTMLDialogElement>(null);

  const buildQueryString = (targetPage: number) => {
    const params = new URLSearchParams();
    params.set('page', String(targetPage));
    params.set('limit', '15');
    if (search.trim()) params.set('search', search.trim());
    if (verdict !== 'ALL') params.set('verdict', verdict);
    if (severity !== 'ALL') params.set('severity', severity);
    if (department !== 'ALL') params.set('department', department);
    if (incidentStatus !== 'ALL') params.set('incidentStatus', incidentStatus);
    return params.toString();
  };

  const fetchLogs = async (targetPage = page) => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQueryString(targetPage);
      const data = await apiFetch<{
        logs: AuditLogItem[];
        pagination: { page: number; totalPages: number; total: number };
      }>(`/api/audit-logs?${qs}`);
      setLogs(data.logs);
      setPage(data.pagination.page);
      setTotalPages(data.pagination.totalPages);
      setTotal(data.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verdict, severity, department, incidentStatus]);

  const handleStatusChange = async (
    id: string,
    nextStatus: 'OPEN' | 'INVESTIGATING' | 'RESOLVED'
  ) => {
    try {
      await apiFetch(`/api/audit-logs/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ incidentStatus: nextStatus }),
      });
      setLogs((prev) =>
        prev.map((log) => (log.id === id ? { ...log, incidentStatus: nextStatus } : log))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleReveal = async (id: string) => {
    setRevealingId(id);
    setError(null);
    try {
      const data = await apiFetch<RevealedEvidence>(`/api/audit-logs/${id}/reveal`);
      setRevealed(data);
      revealDialogRef.current?.showModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reveal evidence.');
    } finally {
      setRevealingId(null);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const qs = buildQueryString(1);
      await downloadCsv(
        `/api/audit-logs/export?${qs}`,
        `shadowguard-audit-log-${new Date().toISOString().slice(0, 10)}.csv`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <FileWarning className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
            {canTriage ? 'Security Alerts & Audit Log' : 'My Safe AI Usage History'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {canTriage
              ? 'Immutable log of every scanned prompt with masked evidence by default, SOC triage workflow, and CSV export.'
              : 'Your personal prompt inspection history through the ShadowGuard Safe AI Gateway.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={exporting}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-cyan-600 dark:hover:bg-cyan-500 text-white text-sm font-semibold shadow-sm disabled:opacity-60 self-start"
        >
          <Download className="w-4 h-4" />
          {exporting ? 'Exporting CSV...' : 'Export Filtered CSV'}
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchLogs(1);
          }}
          className="sm:col-span-2 lg:col-span-4"
        >
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tool, policy, snippet..."
              aria-label="Search audit logs"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
        </form>

        <select
          aria-label="Filter by Verdict"
          value={verdict}
          onChange={(e) => setVerdict(e.target.value)}
          className="lg:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium"
        >
          <option value="ALL">All Verdicts</option>
          <option value="BLOCKED">BLOCKED</option>
          <option value="REDACTED">REDACTED</option>
          <option value="ALLOWED">ALLOWED</option>
        </select>

        <select
          aria-label="Filter by Severity"
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          className="lg:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium"
        >
          <option value="ALL">All Severities</option>
          <option value="CRITICAL">CRITICAL</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>

        <select
          aria-label="Filter by Department"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="lg:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium"
        >
          <option value="ALL">All Depts</option>
          <option value="Engineering">Engineering</option>
          <option value="Finance">Finance</option>
          <option value="HR">HR</option>
          <option value="Marketing">Marketing</option>
          <option value="Sales">Sales</option>
          <option value="Security">Security</option>
        </select>

        <select
          aria-label="Filter by Incident Status"
          value={incidentStatus}
          onChange={(e) => setIncidentStatus(e.target.value)}
          className="lg:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium"
        >
          <option value="ALL">All Statuses</option>
          <option value="OPEN">OPEN</option>
          <option value="INVESTIGATING">INVESTIGATING</option>
          <option value="RESOLVED">RESOLVED</option>
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {/* Audit Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong>{logs.length}</strong> of <strong>{total}</strong> events (masked by
            default)
          </span>
          <button
            type="button"
            onClick={() => fetchLogs(page)}
            className="inline-flex items-center gap-1.5 font-semibold hover:text-slate-900 dark:hover:text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Security Audit Log">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-2.5 py-3">Time</th>
                <th className="px-2.5 py-3">Dept &amp; Tool</th>
                <th className="px-2.5 py-3">Verdict</th>
                <th className="px-2.5 py-3">Severity</th>
                <th className="px-2.5 py-3">Risk</th>
                <th className="px-2.5 py-3">Masked Evidence</th>
                <th className="px-2.5 py-3">Triage</th>
                {canTriage && <th className="px-2.5 py-3 text-right">Details</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={canTriage ? 8 : 7} className="px-4 py-10 text-center text-slate-500">
                    No matching audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-2.5 py-2.5 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {log.toolName}
                      </div>
                      <div className="text-[11px] text-slate-500">{log.department}</div>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <VerdictBadge verdict={log.verdict} compact />
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <SeverityBadge severity={log.severity} />
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <RiskScoreBar score={log.riskScore} />
                    </td>
                    <td className="px-2.5 py-2.5 max-w-[140px]">
                      <div className="text-xs font-mono text-slate-700 dark:text-slate-300 truncate">
                        {log.maskedSnippet}
                      </div>
                      {log.detectedCategories.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {log.detectedCategories.slice(0, 2).map((c) => (
                            <span
                              key={c}
                              className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      {canTriage ? (
                        <select
                          aria-label={`Incident status for ${log.id}`}
                          value={log.incidentStatus}
                          onChange={(e) =>
                            handleStatusChange(
                              log.id,
                              e.target.value as 'OPEN' | 'INVESTIGATING' | 'RESOLVED'
                            )
                          }
                          className="px-1.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-semibold"
                        >
                          <option value="OPEN">OPEN</option>
                          <option value="INVESTIGATING">INVESTIGATING</option>
                          <option value="RESOLVED">RESOLVED</option>
                        </select>
                      ) : (
                        <IncidentStatusBadge status={log.incidentStatus} />
                      )}
                    </td>
                    {canTriage && (
                      <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleReveal(log.id)}
                          disabled={revealingId === log.id}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-300 dark:border-slate-700 hover:border-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-400"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {revealingId === log.id ? '...' : 'Reveal'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => fetchLogs(page - 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => fetchLogs(page + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Role-Gated Forensic Evidence Reveal Dialog */}
      <dialog
        ref={revealDialogRef}
        aria-labelledby="forensic-modal-title"
        className="w-full max-w-3xl rounded-2xl p-0 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h1 id="forensic-modal-title" className="text-base font-bold flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-500" />
            Role-Gated Forensic Evidence Inspection
          </h1>
          <button
            type="button"
            onClick={() => revealDialogRef.current?.close()}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
            aria-label="Close evidence dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {revealed && (
          <div className="p-6 space-y-4">
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
              <strong>SOC Forensic Notice:</strong> Unmasked payload access is restricted to{' '}
              <code>ADMIN</code> and <code>ANALYST</code> roles for incident investigation.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-bold uppercase text-rose-600 dark:text-rose-400 mb-1.5">
                  Revealed Original Payload
                </div>
                <pre className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono whitespace-pre-wrap break-words max-h-60 overflow-auto">
                  {revealed.originalPrompt}
                </pre>
              </div>
              <div>
                <div className="text-xs font-bold uppercase text-emerald-600 dark:text-emerald-400 mb-1.5">
                  Sanitized Safe Payload
                </div>
                <pre className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono whitespace-pre-wrap break-words max-h-60 overflow-auto">
                  {revealed.sanitizedPrompt}
                </pre>
              </div>
            </div>

            {revealed.semanticSummary && (
              <div className="text-xs text-slate-600 dark:text-slate-300">
                <strong>Summary:</strong> {revealed.semanticSummary}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => revealDialogRef.current?.close()}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
              >
                Close Forensic View
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
