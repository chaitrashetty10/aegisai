import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { FindingStatus, Severity, Verdict } from '../types/aegis';

export function VerdictTag({ verdict }: { verdict: Verdict }) {
  const styles: Record<Verdict, string> = {
    Pass: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    Fail: 'text-red-800 bg-red-50 border-red-200',
    Inconclusive: 'text-amber-800 bg-amber-50 border-amber-200',
    Error: 'text-slate-700 bg-slate-100 border-slate-300',
  };

  const Icon =
    verdict === 'Pass'
      ? CheckCircle2
      : verdict === 'Fail'
        ? XCircle
        : verdict === 'Inconclusive'
          ? HelpCircle
          : AlertOctagon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium border rounded whitespace-nowrap shrink-0 ${styles[verdict]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{verdict}</span>
    </span>
  );
}

export function SeverityTag({ severity }: { severity: Severity | null }) {
  if (!severity) {
    return <span className="text-xs text-slate-400 font-mono whitespace-nowrap">—</span>;
  }

  const styles: Record<Severity, string> = {
    Critical: 'text-red-900 bg-red-100 border-red-300',
    High: 'text-red-800 bg-red-50 border-red-200',
    Medium: 'text-amber-800 bg-amber-50 border-amber-200',
    Low: 'text-slate-700 bg-slate-100 border-slate-300',
    Informational: 'text-slate-600 bg-slate-50 border-slate-200',
  };

  const Icon = severity === 'Critical' || severity === 'High' ? ShieldAlert : AlertTriangle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium border rounded whitespace-nowrap shrink-0 ${styles[severity]}`}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{severity}</span>
    </span>
  );
}

export function StatusTag({ status }: { status: FindingStatus }) {
  const styles: Record<FindingStatus, string> = {
    Proposed: 'text-blue-800 bg-blue-50 border-blue-200',
    Investigating: 'text-amber-800 bg-amber-50 border-amber-200',
    Open: 'text-red-800 bg-red-50 border-red-200',
    InProgress: 'text-indigo-800 bg-indigo-50 border-indigo-200',
    Resolved: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    AcceptedRisk: 'text-slate-800 bg-slate-100 border-slate-300',
    Rejected: 'text-slate-500 bg-slate-50 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium border rounded whitespace-nowrap shrink-0 ${styles[status]}`}
    >
      <Clock className="w-3 h-3 shrink-0 opacity-70" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
