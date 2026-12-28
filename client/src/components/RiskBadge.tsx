import React from 'react';

export function SeverityBadge({ severity }: { severity: string }) {
  const styles: Record<string, string> = {
    CRITICAL:
      'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800',
    HIGH:
      'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
    MEDIUM:
      'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800',
    LOW:
      'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border tracking-wide ${
        styles[severity] || styles.LOW
      }`}
    >
      {severity}
    </span>
  );
}

export function VerdictBadge({ verdict, compact = false }: { verdict: string; compact?: boolean }) {
  const styles: Record<string, string> = {
    BLOCKED:
      'bg-rose-600 text-white border-rose-700 dark:bg-rose-600/90 dark:text-white dark:border-rose-500',
    REDACTED:
      'bg-amber-500 text-slate-950 border-amber-600 dark:bg-amber-500/90 dark:text-slate-950 dark:border-amber-400',
    ALLOWED:
      'bg-emerald-600 text-white border-emerald-700 dark:bg-emerald-600/90 dark:text-white dark:border-emerald-500',
  };

  const labels: Record<string, string> = {
    BLOCKED: 'BLOCKED',
    REDACTED: compact ? 'REDACTED' : 'REDACTED & ALLOWED',
    ALLOWED: 'ALLOWED',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border tracking-wide whitespace-nowrap ${
        styles[verdict] || styles.ALLOWED
      }`}
    >
      {labels[verdict] || verdict}
    </span>
  );
}

export function ToolStatusBadge({ status, compact = false }: { status: string; compact?: boolean }) {
  const styles: Record<string, string> = {
    APPROVED:
      'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800',
    RESTRICTED:
      'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
    SHADOW:
      'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800',
  };

  const labels: Record<string, string> = {
    APPROVED: 'Approved',
    RESTRICTED: 'Restricted',
    SHADOW: compact ? 'Shadow AI' : 'Shadow / Unauthorized',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
        styles[status] || styles.SHADOW
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === 'APPROVED'
            ? 'bg-emerald-500'
            : status === 'RESTRICTED'
            ? 'bg-amber-500'
            : 'bg-rose-500 animate-pulse'
        }`}
      />
      {labels[status] || status}
    </span>
  );
}

export function IncidentStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    OPEN:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    INVESTIGATING:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    RESOLVED:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
        styles[status] || styles.OPEN
      }`}
    >
      {status}
    </span>
  );
}

export function ActionBadge({ action }: { action: string }) {
  const styles: Record<string, string> = {
    BLOCK: 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300',
    REDACT: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300',
    WARN: 'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300',
    ALLOW: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${styles[action] || styles.WARN}`}>
      {action}
    </span>
  );
}

export const RiskScoreBar: React.FC<{ score: number }> = ({ score }) => {
  const color =
    score >= 80
      ? 'bg-rose-500'
      : score >= 55
      ? 'bg-amber-500'
      : score >= 30
      ? 'bg-sky-500'
      : 'bg-emerald-500';

  return (
    <div className="flex items-center gap-1.5">
      <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, score)}%` }} />
      </div>
      <span className="text-xs font-mono font-semibold tabular-nums">{score}</span>
    </div>
  );
};
