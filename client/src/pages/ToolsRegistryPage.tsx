import { useEffect, useState } from 'react';
import {
  Radar,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  HardDrive,
  Radio,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AiTool, TelemetrySyncLog } from '../types';
import { RiskScoreBar, ToolStatusBadge } from '../components/RiskBadge';
import { useAuth } from '../context/AuthContext';

export function ToolsRegistryPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [tools, setTools] = useState<AiTool[]>([]);
  const [syncLogs, setSyncLogs] = useState<TelemetrySyncLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const fetchTools = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ tools: AiTool[]; syncLogs: TelemetrySyncLog[] }>('/api/tools');
      setTools(data.tools);
      setSyncLogs(data.syncLogs || []);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load AI tool registry.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTools();
  }, []);

  const handleStatusChange = async (toolId: string, nextStatus: 'APPROVED' | 'RESTRICTED' | 'SHADOW') => {
    setUpdatingId(toolId);
    setBanner(null);
    try {
      const res = await apiFetch<{ tool: AiTool; message: string }>(`/api/tools/${toolId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setTools((prev) => prev.map((t) => (t.id === toolId ? res.tool : t)));
      setBanner({ type: 'success', text: res.message });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update tool status.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleTelemetrySync = async () => {
    setSyncing(true);
    setBanner(null);
    try {
      const res = await apiFetch<{
        syncLog: TelemetrySyncLog;
        newlyDiscoveredTool: AiTool | null;
        tools: AiTool[];
      }>('/api/tools/telemetry-sync', { method: 'POST' });

      setTools(res.tools);
      setSyncLogs((prev) => [res.syncLog, ...prev].slice(0, 8));
      setBanner({
        type: 'success',
        text: res.syncLog.summary,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Telemetry sync failed.',
      });
    } finally {
      setSyncing(false);
    }
  };

  const filteredTools =
    statusFilter === 'ALL' ? tools : tools.filter((t) => t.status === statusFilter);

  const approvedCount = tools.filter((t) => t.status === 'APPROVED').length;
  const restrictedCount = tools.filter((t) => t.status === 'RESTRICTED').length;
  const shadowCount = tools.filter((t) => t.status === 'SHADOW').length;
  const totalExposureMb = (
    tools.reduce((sum, t) => sum + t.dataExposureVolumeKb, 0) / 1024
  ).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Radar className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
            Shadow AI Discovery &amp; Tool Registry
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Continuous discovery of generative AI endpoints via browser extension &amp; network proxy
            telemetry. Status updates immediately change Live Interceptor policy enforcement.
          </p>
        </div>

        <button
          type="button"
          onClick={handleTelemetrySync}
          disabled={syncing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-md shadow-cyan-500/20 disabled:opacity-60 self-start"
        >
          <Radio className={`w-4 h-4 ${syncing ? 'animate-ping' : ''}`} />
          {syncing ? 'Ingesting Proxy Telemetry...' : 'Simulate Telemetry Sync'}
        </button>
      </div>

      {banner && (
        <div
          role="status"
          className={`p-3.5 rounded-xl border text-sm flex items-center gap-2.5 ${
            banner.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{banner.text}</span>
        </div>
      )}

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Shadow / Unauthorized</span>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">
            {shadowCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Restricted / Governed</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-1">
            {restrictedCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Enterprise Approved</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            {approvedCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Observed Prompt Volume</span>
            <HardDrive className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="text-2xl font-extrabold font-mono mt-1">{totalExposureMb} MB</div>
        </div>
      </div>

      {/* Filter Bar + Registry Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', 'SHADOW', 'RESTRICTED', 'APPROVED'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === tab
                    ? 'bg-slate-900 text-white dark:bg-cyan-600'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab === 'ALL' ? `All Tools (${tools.length})` : tab}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={fetchTools}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-label="AI Tool Registry">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/80 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3 py-3">Tool Name</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Users</th>
                <th className="px-3 py-3">Risk</th>
                <th className="px-3 py-3 text-right">Exposure</th>
                <th className="px-3 py-3">Last Seen</th>
                {isAdmin && <th className="px-3 py-3">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredTools.map((tool) => (
                <tr key={tool.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <th scope="row" className="px-3 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    <div className="text-xs font-bold">{tool.name}</div>
                    <div className="text-[11px] font-mono font-normal text-slate-500 dark:text-slate-400">
                      {tool.domain}
                    </div>
                  </th>
                  <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    <div>{tool.category}</div>
                    <div className="text-[11px] text-slate-400">{tool.vendor}</div>
                  </td>
                  <td className="px-2.5 py-3 whitespace-nowrap">
                    <ToolStatusBadge status={tool.status} compact />
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-xs font-semibold">
                    {tool.activeEmployees}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <RiskScoreBar score={tool.riskScore} />
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-xs whitespace-nowrap">
                    {tool.dataExposureVolumeKb.toLocaleString()} KB
                  </td>
                  <td className="px-3 py-3 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                    {new Date(tool.lastSeenAt).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  {isAdmin && (
                    <td className="px-3 py-3 whitespace-nowrap">
                      <select
                        aria-label={`Change status for ${tool.name}`}
                        value={tool.status}
                        disabled={updatingId === tool.id}
                        onChange={(e) =>
                          handleStatusChange(
                            tool.id,
                            e.target.value as 'APPROVED' | 'RESTRICTED' | 'SHADOW'
                          )
                        }
                        className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50"
                      >
                        <option value="APPROVED">Approved</option>
                        <option value="RESTRICTED">Restricted</option>
                        <option value="SHADOW">Shadow</option>
                      </select>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Telemetry Sync History */}
      {syncLogs.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h2 className="text-sm font-bold mb-3">Recent Proxy &amp; Browser Extension Telemetry Syncs</h2>
          <div className="space-y-2.5">
            {syncLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{log.source}</div>
                  <div className="text-slate-600 dark:text-slate-400">{log.summary}</div>
                </div>
                <div className="font-mono text-slate-500 whitespace-nowrap shrink-0">
                  {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
