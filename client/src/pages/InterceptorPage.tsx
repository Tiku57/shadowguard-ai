import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Send,
  Sparkles,
  Cpu,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileCode2,
  ArrowRight,
  Lock,
  Layers,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AiTool, DemoPreset, InterceptionResult } from '../types';
import { SeverityBadge, ToolStatusBadge, VerdictBadge } from '../components/RiskBadge';
import { useAuth } from '../context/AuthContext';

const DEPARTMENTS = ['Engineering', 'Finance', 'HR', 'Marketing', 'Sales', 'Security'];

function renderHighlightedSanitized(text: string) {
  const parts = text.split(/(\[REDACTED_[A-Z0-9_]+\])/g);
  return parts.map((part, idx) =>
    /^\[REDACTED_[A-Z0-9_]+\]$/.test(part) ? (
      <span
        key={idx}
        className="inline-block px-1.5 py-0.5 mx-0.5 rounded bg-amber-200/90 dark:bg-amber-500/25 text-amber-950 dark:text-amber-200 font-mono text-xs font-bold border border-amber-400/70 dark:border-amber-500/40"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export function InterceptorPage() {
  const { user } = useAuth();
  const [tools, setTools] = useState<AiTool[]>([]);
  const [presets, setPresets] = useState<DemoPreset[]>([]);
  const [selectedTool, setSelectedTool] = useState('ChatGPT');
  const [department, setDepartment] = useState(user?.department || 'Engineering');
  const [prompt, setPrompt] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<InterceptionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<{ tools: AiTool[] }>('/api/tools'),
      apiFetch<{ presets: DemoPreset[] }>('/api/interceptor/presets'),
    ])
      .then(([toolsRes, presetsRes]) => {
        setTools(toolsRes.tools);
        setPresets(presetsRes.presets);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load workspace.'));
  }, []);

  const currentToolObj = tools.find((t) => t.name === selectedTool);

  const handleLoadPreset = (preset: DemoPreset) => {
    setSelectedTool(preset.toolName);
    setDepartment(preset.department);
    setPrompt(preset.prompt);
    setError(null);
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) {
      setError('Enter a prompt or select a 1-click demo preset to scan.');
      return;
    }

    setAnalyzing(true);
    setError(null);
    try {
      const data = await apiFetch<InterceptionResult>('/api/interceptor/analyze', {
        method: 'POST',
        body: JSON.stringify({
          toolName: selectedTool,
          department,
          prompt,
        }),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prompt analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
            Live Prompt Interceptor &amp; Safe AI Gateway
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Inspect outbound prompts in real time across Regex/Luhn, Shannon Entropy, and Semantic
            layers before confidential data leaves your enterprise perimeter.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-lg self-start">
          <Layers className="w-3.5 h-3.5 text-cyan-500" />
          Pipeline: Regex + Entropy + Semantic + Policy Engine
        </div>
      </div>

      {/* 1-Click Demo Presets */}
      <section aria-label="One-click demo presets" className="space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          1-Click Demo Presets (Fast Evaluation)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {presets.map((preset) => {
            const isBlock = preset.badge.includes('BLOCKED');
            const isRedact = preset.badge.includes('REDACTED');
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset)}
                className="text-left p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 dark:hover:border-cyan-500 shadow-sm transition-all group"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400">
                    {preset.title}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isBlock
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                        : isRedact
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                    }`}
                  >
                    {preset.badge.replace('Expected: ', '')}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {preset.description}
                </p>
                <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  <span>Target: {preset.toolName}</span>
                  <span>{preset.department}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Composer Card */}
      <form
        onSubmit={handleAnalyze}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label
              htmlFor="target-tool"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Target AI Tool
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <select
                id="target-tool"
                value={selectedTool}
                onChange={(e) => setSelectedTool(e.target.value)}
                className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {tools.map((tool) => (
                  <option key={tool.id} value={tool.name}>
                    {tool.name} ({tool.status} — Risk {tool.riskScore})
                  </option>
                ))}
              </select>
              {currentToolObj && <ToolStatusBadge status={currentToolObj.status} />}
            </div>
          </div>

          <div>
            <label
              htmlFor="source-department"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Department Context
            </label>
            <select
              id="source-department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="prompt-input"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Outbound Prompt / Code / Document Snippet
            </label>
            <span className="text-xs font-mono text-slate-400">{prompt.length} chars</span>
          </div>
          <textarea
            id="prompt-input"
            rows={7}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Paste code, financial data, HR records, or enter a business prompt to test real-time DLP inspection and policy enforcement..."
            className="w-full p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-500" />
            Every scan is evaluated against live Governance Policies and logged immutably to the Audit Log.
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setPrompt('');
                setResult(null);
                setError(null);
              }}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Clear
            </button>
            <button
              type="submit"
              disabled={analyzing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-md shadow-cyan-500/20 transition-all disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {analyzing ? 'Scanning via DLP Gateway...' : 'Analyze & Send'}
            </button>
          </div>
        </div>
      </form>

      {/* Live Interception Result Panel */}
      {result && (
        <section aria-label="Interception analysis results" className="space-y-5">
          {/* Verdict Banner */}
          <div
            className={`rounded-2xl border p-5 shadow-sm ${
              result.verdict === 'BLOCKED'
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800'
                : result.verdict === 'REDACTED'
                ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800'
                : 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`p-2.5 rounded-xl shrink-0 ${
                    result.verdict === 'BLOCKED'
                      ? 'bg-rose-600 text-white'
                      : result.verdict === 'REDACTED'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {result.verdict === 'BLOCKED' ? (
                    <ShieldOff className="w-6 h-6" />
                  ) : result.verdict === 'REDACTED' ? (
                    <AlertTriangle className="w-6 h-6" />
                  ) : (
                    <ShieldCheck className="w-6 h-6" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <VerdictBadge verdict={result.verdict} />
                    <SeverityBadge severity={result.severity} />
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700">
                      Risk Score: {result.riskScore}/100
                    </span>
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {result.latencyMs}ms
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {result.reason}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    <strong className="font-semibold">Semantic Context ({result.semanticProvider}):</strong>{' '}
                    {result.semanticSummary}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {result.complianceTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-md text-xs font-bold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  >
                    {tag}
                  </span>
                ))}
                <Link
                  to="/audit-logs"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-cyan-500 transition-colors"
                >
                  View in Audit Log <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Side-by-Side Diff Viewer (Original vs Sanitized Prompt) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <FileCode2 className="w-4 h-4" /> Original Outbound Prompt
                </span>
                <span className="text-xs font-mono text-slate-500">
                  {result.findings.length} finding(s)
                </span>
              </div>
              <pre className="p-4 text-xs font-mono whitespace-pre-wrap break-words text-slate-700 dark:text-slate-300 leading-relaxed flex-1">
                {result.originalPrompt}
              </pre>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Sanitized / Redacted Payload
                </span>
                <span className="text-xs font-mono text-slate-500">
                  {result.verdict === 'BLOCKED' ? 'Transmission Halted' : 'Safe for AI Transmission'}
                </span>
              </div>
              <div className="p-4 text-xs font-mono whitespace-pre-wrap break-words text-slate-700 dark:text-slate-300 leading-relaxed flex-1">
                {renderHighlightedSanitized(result.sanitizedPrompt)}
              </div>
            </div>
          </div>

          {/* Detected DLP Findings Breakdown */}
          {result.findings.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-cyan-500" />
                  Multi-Layer DLP Detections ({result.findings.length})
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {result.detectedCategories.map((cat) => (
                    <span
                      key={cat}
                      className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              </div>
              <div className="table-wrapper" tabIndex={0} role="region" aria-label="DLP findings">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-950/80 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Layer</th>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-4 py-2.5">Rule / Signal</th>
                      <th className="px-4 py-2.5">Masked Evidence</th>
                      <th className="px-4 py-2.5">Replacement Tag</th>
                      <th className="px-4 py-2.5 text-right">Confidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {result.findings.map((f) => (
                      <tr key={f.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                            {f.layer}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold">{f.category}</td>
                        <td className="px-4 py-2.5 text-xs font-medium">{f.label}</td>
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                          {f.maskedValue}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-amber-700 dark:text-amber-300">
                          {f.redactionTag}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold">
                          {Math.round(f.confidence * 100)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Simulated Safe AI Response or Block Confirmation */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold mb-2 flex items-center gap-2">
              {result.verdict === 'BLOCKED' ? (
                <>
                  <ShieldOff className="w-4 h-4 text-rose-500" />
                  Zero-Trust Perimeter Enforcement — Payload Stopped
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                  Simulated Safe AI Gateway Response ({result.tool.name})
                </>
              )}
            </h2>
            {result.aiResponse ? (
              <pre className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-sans whitespace-pre-wrap text-slate-800 dark:text-slate-200 leading-relaxed">
                {result.aiResponse}
              </pre>
            ) : (
              <div className="p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200">
                0 bytes were transmitted to <strong>{result.tool.name}</strong>. An automated
                security alert (Event ID <code className="font-mono">{result.eventId}</code>) has
                been created for SOC triage. To complete this task safely, remove secrets or switch
                to an <strong>Approved</strong> gateway such as{' '}
                <strong>Internal Enterprise LLM</strong>.
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
