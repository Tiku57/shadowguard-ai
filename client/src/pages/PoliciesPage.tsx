import React, { useEffect, useRef, useState } from 'react';
import {
  Scale,
  Plus,
  Pencil,
  Trash2,
  Power,
  Lock,
  CheckCircle2,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AiTool, GovernancePolicy } from '../types';
import { ActionBadge, SeverityBadge } from '../components/RiskBadge';
import { useAuth } from '../context/AuthContext';

const DATA_CATEGORY_OPTIONS = [
  { id: 'API_KEY', label: 'API Keys & Secrets' },
  { id: 'PII', label: 'PII (Email, SSN, Card, PAN)' },
  { id: 'SOURCE_CODE', label: 'Proprietary Source Code' },
  { id: 'FINANCIAL', label: 'Financial Data & IBAN' },
  { id: 'IP_CONFIDENTIAL', label: 'Confidential IP / M&A' },
  { id: 'HIGH_ENTROPY', label: 'High-Entropy Tokens' },
];

const DEPARTMENT_OPTIONS = ['ALL', 'Engineering', 'Finance', 'HR', 'Marketing', 'Sales', 'Security'];
const COMPLIANCE_OPTIONS: Array<'SOC2' | 'GDPR' | 'HIPAA' | 'EU_AI_ACT'> = [
  'SOC2',
  'GDPR',
  'HIPAA',
  'EU_AI_ACT',
];

interface PolicyFormState {
  name: string;
  description: string;
  enabled: boolean;
  targetTools: string[];
  dataCategories: string[];
  departmentScope: string;
  action: 'BLOCK' | 'REDACT' | 'WARN' | 'ALLOW';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  complianceTag: 'GDPR' | 'SOC2' | 'HIPAA' | 'EU_AI_ACT';
}

const EMPTY_FORM: PolicyFormState = {
  name: '',
  description: '',
  enabled: true,
  targetTools: ['ALL_UNAUTHORIZED'],
  dataCategories: ['API_KEY'],
  departmentScope: 'ALL',
  action: 'BLOCK',
  severity: 'CRITICAL',
  complianceTag: 'SOC2',
};

export function PoliciesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [policies, setPolicies] = useState<GovernancePolicy[]>([]);
  const [tools, setTools] = useState<AiTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PolicyFormState>(EMPTY_FORM);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [polRes, toolRes] = await Promise.all([
        apiFetch<{ policies: GovernancePolicy[] }>('/api/policies'),
        apiFetch<{ tools: AiTool[] }>('/api/tools'),
      ]);
      setPolicies(polRes.policies);
      setTools(toolRes.tools);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load policies.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    dialogRef.current?.showModal();
  };

  const openEditModal = (policy: GovernancePolicy) => {
    setEditingId(policy.id);
    setForm({
      name: policy.name,
      description: policy.description,
      enabled: policy.enabled,
      targetTools: policy.targetTools,
      dataCategories: policy.dataCategories,
      departmentScope: policy.departmentScope,
      action: policy.action,
      severity: policy.severity,
      complianceTag: policy.complianceTag,
    });
    dialogRef.current?.showModal();
  };

  const closeModal = () => {
    dialogRef.current?.close();
  };

  const toggleMulti = (field: 'targetTools' | 'dataCategories', value: string) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      const next = exists ? prev[field].filter((v) => v !== value) : [...prev[field], value];
      return { ...prev, [field]: next.length > 0 ? next : [value] };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      if (editingId) {
        const res = await apiFetch<{ policy: GovernancePolicy }>(`/api/policies/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setPolicies((prev) => prev.map((p) => (p.id === editingId ? res.policy : p)));
        setBanner({
          type: 'success',
          text: `Policy "${res.policy.name}" updated. Live Prompt Interceptor enforcement is now active.`,
        });
      } else {
        const res = await apiFetch<{ policy: GovernancePolicy }>('/api/policies', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setPolicies((prev) => [res.policy, ...prev]);
        setBanner({
          type: 'success',
          text: `Policy "${res.policy.name}" created and enforced immediately.`,
        });
      }
      closeModal();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save policy.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (policy: GovernancePolicy) => {
    setBanner(null);
    try {
      const res = await apiFetch<{ policy: GovernancePolicy }>(`/api/policies/${policy.id}/toggle`, {
        method: 'PATCH',
      });
      setPolicies((prev) => prev.map((p) => (p.id === policy.id ? res.policy : p)));
      setBanner({
        type: 'success',
        text: `Policy "${res.policy.name}" ${
          res.policy.enabled ? 'ENABLED' : 'DISABLED'
        }. Live Interceptor updated immediately.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to toggle policy.',
      });
    }
  };

  const handleDelete = async (policy: GovernancePolicy) => {
    if (!window.confirm(`Delete governance policy "${policy.name}"?`)) return;
    setBanner(null);
    try {
      await apiFetch(`/api/policies/${policy.id}`, { method: 'DELETE' });
      setPolicies((prev) => prev.filter((p) => p.id !== policy.id));
      setBanner({ type: 'success', text: `Policy "${policy.name}" removed.` });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete policy.',
      });
    }
  };

  const toolTargets = ['ALL_UNAUTHORIZED', 'ALL', ...tools.map((t) => t.name)];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Scale className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
            Policy Engine &amp; Governance Rules
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Configure real-time blocking, automatic redaction, and compliance rules across AI tools
            and departments. Every edit takes effect immediately in the Live Prompt Interceptor.
          </p>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-md shadow-cyan-500/20 self-start"
          >
            <Plus className="w-4 h-4" /> Create Policy
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 self-start">
            <Lock className="w-3.5 h-3.5" /> Read-Only Access ({user?.role})
          </div>
        )}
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

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {policies.map((policy) => (
            <article
              key={policy.id}
              className={`rounded-2xl border p-5 transition-all bg-white dark:bg-slate-900 shadow-sm ${
                policy.enabled
                  ? 'border-slate-200 dark:border-slate-800'
                  : 'border-slate-200/70 dark:border-slate-800/60 opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-base text-slate-900 dark:text-white">
                      {policy.name}
                    </h2>
                    <ActionBadge action={policy.action} />
                    <SeverityBadge severity={policy.severity} />
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
                      {policy.complianceTag}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {policy.description}
                  </p>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleToggle(policy)}
                    aria-label={`${policy.enabled ? 'Disable' : 'Enable'} ${policy.name}`}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                      policy.enabled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {policy.enabled ? 'Active' : 'Paused'}
                  </button>
                )}
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                    Target AI Tools
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {policy.targetTools.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                    Data Categories
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {policy.dataCategories.map((c) => (
                      <span
                        key={c}
                        className="px-2 py-0.5 rounded bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 font-mono text-[11px]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                    Department Scope
                  </div>
                  <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 font-semibold">
                    {policy.departmentScope}
                  </span>
                </div>
              </div>

              {isAdmin && (
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(policy)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(policy)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Native <dialog> Modal for Create / Edit Policy (Modern Web Guidance) */}
      <dialog
        ref={dialogRef}
        aria-labelledby="policy-modal-title"
        className="w-full max-w-2xl rounded-2xl p-0 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h1 id="policy-modal-title" className="text-lg font-bold">
            {editingId ? 'Edit Governance Policy' : 'Create New Governance Policy'}
          </h1>
          <button
            type="button"
            onClick={closeModal}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          <div>
            <label htmlFor="pol-name" className="block text-xs font-semibold uppercase mb-1">
              Policy Name
            </label>
            <input
              id="pol-name"
              type="text"
              required
              autoFocus
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Block Production Keys on External LLMs"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>

          <div>
            <label htmlFor="pol-desc" className="block text-xs font-semibold uppercase mb-1">
              Description
            </label>
            <textarea
              id="pol-desc"
              rows={2}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Explain what this rule enforces and why..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label htmlFor="pol-action" className="block text-xs font-semibold uppercase mb-1">
                Enforcement Action
              </label>
              <select
                id="pol-action"
                value={form.action}
                onChange={(e) =>
                  setForm({ ...form, action: e.target.value as PolicyFormState['action'] })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                <option value="BLOCK">BLOCK</option>
                <option value="REDACT">REDACT</option>
                <option value="WARN">WARN</option>
                <option value="ALLOW">ALLOW</option>
              </select>
            </div>

            <div>
              <label htmlFor="pol-sev" className="block text-xs font-semibold uppercase mb-1">
                Severity
              </label>
              <select
                id="pol-sev"
                value={form.severity}
                onChange={(e) =>
                  setForm({ ...form, severity: e.target.value as PolicyFormState['severity'] })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>

            <div>
              <label htmlFor="pol-dept" className="block text-xs font-semibold uppercase mb-1">
                Department
              </label>
              <select
                id="pol-dept"
                value={form.departmentScope}
                onChange={(e) => setForm({ ...form, departmentScope: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                {DEPARTMENT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pol-comp" className="block text-xs font-semibold uppercase mb-1">
                Compliance Tag
              </label>
              <select
                id="pol-comp"
                value={form.complianceTag}
                onChange={(e) =>
                  setForm({
                    ...form,
                    complianceTag: e.target.value as PolicyFormState['complianceTag'],
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                {COMPLIANCE_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase mb-1.5">Data Categories</div>
            <div className="flex flex-wrap gap-2">
              {DATA_CATEGORY_OPTIONS.map((cat) => {
                const active = form.dataCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleMulti('dataCategories', cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-cyan-600 text-white border-cyan-600'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase mb-1.5">Target AI Tools</div>
            <div className="flex flex-wrap gap-2">
              {toolTargets.map((target) => {
                const active = form.targetTools.includes(target);
                return (
                  <button
                    key={target}
                    type="button"
                    onClick={() => toggleMulti('targetTools', target)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {target}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Policy' : 'Create Policy'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
