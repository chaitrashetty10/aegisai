import { useMemo, useState } from 'react';
import { AlertTriangle, ShieldCheck, Sparkles, UserCog } from 'lucide-react';
import type {
  Actor,
  Application,
  Finding,
  FindingStatus,
  ScenarioExecution,
  Severity,
  TestRun,
} from '../types/aegis';
import { SeverityTag, StatusTag, VerdictTag } from './SemanticTag';

interface FindingsViewProps {
  currentActor: Actor;
  applications: Application[];
  findings: Finding[];
  runs: TestRun[];
  selectedFindingId: string | null;
  onSelectFinding: (id: string | null) => void;
  onTransitionFinding: (payload: {
    findingId: string;
    targetStatus: FindingStatus;
    note?: string;
    owner?: string;
    rejectionReason?: string;
    disposition?: string;
    acceptedRiskJustification?: string;
    acceptedRiskExpiry?: string;
  }) => Promise<void>;
  onAssignOwner: (findingId: string, owner: string) => Promise<void>;
  onExplainFinding: (findingId: string) => Promise<void>;
  onPromoteInconclusive: (executionId: string, reason: string) => Promise<void>;
}

const STATUS_HELP: Record<FindingStatus, string> = {
  Proposed: 'New issue detected. Waiting for an independent Reviewer to confirm or reject it.',
  Investigating: 'Flagged for double-checking before making a final decision.',
  Open: 'Confirmed security issue. Ready for an engineer to assign and start fixing.',
  InProgress: 'Fix is underway. Once fixed in the sandbox, run a retest before closing.',
  Resolved: 'Fix verified by a passing retest of the same security check.',
  AcceptedRisk: 'Approved as an accepted business risk by an Admin with an expiry date.',
  Rejected: 'Reviewed and dismissed with a documented reason.',
};

export function FindingsView({
  currentActor,
  applications,
  findings,
  runs,
  selectedFindingId,
  onSelectFinding,
  onTransitionFinding,
  onAssignOwner,
  onExplainFinding,
  onPromoteInconclusive,
}: FindingsViewProps) {
  const [tab, setTab] = useState<'findings' | 'inconclusive'>('findings');
  const [appFilter, setAppFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');

  const [actionMode, setActionMode] = useState<
    null | 'Open' | 'Investigating' | 'Proposed' | 'InProgress' | 'Resolved' | 'AcceptedRisk' | 'Rejected'
  >(null);
  const [actionText, setActionText] = useState('');
  const [actionOwner, setActionOwner] = useState('Alex Rivera');
  const [riskExpiry, setRiskExpiry] = useState('2027-05-30');
  const [explaining, setExplaining] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(false);

  const [promoteExecId, setPromoteExecId] = useState<string | null>(null);
  const [promoteReason, setPromoteReason] = useState('');

  const inconclusiveItems = useMemo(() => {
    const list: { run: TestRun; execution: ScenarioExecution; appName: string }[] = [];
    for (const r of runs) {
      const appName = applications.find((a) => a.id === r.applicationId)?.name ?? r.applicationId;
      for (const ex of r.executions) {
        if (ex.verdict === 'Inconclusive' && !ex.promotedToFindingId) {
          list.push({ run: r, execution: ex, appName });
        }
      }
    }
    return list;
  }, [runs, applications]);

  const categories = useMemo(
    () => Array.from(new Set(findings.map((f) => f.category))),
    [findings],
  );
  const owners = useMemo(
    () => Array.from(new Set(findings.map((f) => f.owner ?? 'Unassigned'))),
    [findings],
  );

  const filteredFindings = useMemo(() => {
    return findings.filter((f) => {
      if (appFilter !== 'all' && f.applicationId !== appFilter) return false;
      if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
      if (ownerFilter !== 'all' && (f.owner ?? 'Unassigned') !== ownerFilter) return false;
      return true;
    });
  }, [findings, appFilter, severityFilter, statusFilter, categoryFilter, ownerFilter]);

  const activeFinding =
    filteredFindings.find((f) => f.id === selectedFindingId) ??
    findings.find((f) => f.id === selectedFindingId) ??
    filteredFindings[0] ??
    null;

  const isSeparationOfDutiesBlocked =
    activeFinding !== null && activeFinding.runInitiatorId === currentActor.id;

  const handleConfirmAction = async () => {
    if (!activeFinding || !actionMode) return;
    setSubmittingAction(true);
    try {
      await onTransitionFinding({
        findingId: activeFinding.id,
        targetStatus: actionMode,
        note: actionText,
        owner: actionMode === 'Open' ? actionOwner : undefined,
        rejectionReason: actionMode === 'Rejected' ? actionText : undefined,
        disposition: actionMode === 'Resolved' ? actionText : undefined,
        acceptedRiskJustification: actionMode === 'AcceptedRisk' ? actionText : undefined,
        acceptedRiskExpiry: actionMode === 'AcceptedRisk' ? riskExpiry : undefined,
      });
      setActionMode(null);
      setActionText('');
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleExplain = async () => {
    if (!activeFinding) return;
    setExplaining(true);
    try {
      await onExplainFinding(activeFinding.id);
    } finally {
      setExplaining(false);
    }
  };

  const handlePromote = async (executionId: string) => {
    setSubmittingAction(true);
    try {
      await onPromoteInconclusive(executionId, promoteReason);
      setPromoteExecId(null);
      setPromoteReason('');
      setTab('findings');
    } finally {
      setSubmittingAction(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="bg-white border border-slate-200 rounded-lg p-4 text-xs text-slate-600 leading-relaxed">
        <span className="font-semibold text-slate-900">Step 3 Goal: </span>
        Review confirmed security issues, ask Gemini for plain-English fix advice, and track fixes through to a verified passing retest. To keep reviews fair, whoever ran a test cannot approve or reject its findings.
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('findings')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'findings'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Confirmed Issues ({findings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('inconclusive')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'inconclusive'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mixed Results Queue ({inconclusiveItems.length})
          </button>
        </div>

        <span className="text-xs text-slate-500">
          Signed in as <strong className="text-slate-800">{currentActor.name}</strong> ({currentActor.role})
        </span>
      </div>

      {tab === 'inconclusive' ? (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Mixed Results Waiting for Review
            </h2>
            <p className="text-xs text-slate-500">
              When a check passes once and fails twice (or vice versa), it stays here instead of counting as a confirmed issue. A Reviewer can promote it as a Low-severity issue if needed.
            </p>
          </div>

          {inconclusiveItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No mixed results are waiting for review right now.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {inconclusiveItems.map(({ run, execution, appName }) => (
                <div key={execution.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {execution.scenarioId} · {appName}
                        </span>
                        <VerdictTag verdict="Inconclusive" />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Run {run.id} (Started by {run.initiatedByName}) · 3-Try Results:{' '}
                        <span className="font-mono">{execution.repeats.map((r) => r.outcome).join(' / ')}</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setPromoteExecId((prev) => (prev === execution.id ? null : execution.id))
                      }
                      className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                    >
                      Promote to Issue (Low Severity)
                    </button>
                  </div>

                  <p className="text-xs text-slate-600">{execution.rationale}</p>

                  {promoteExecId === execution.id && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
                      <label className="block text-xs font-medium text-slate-700">
                        Why should this mixed result be tracked? (at least 10 characters)
                      </label>
                      <textarea
                        rows={2}
                        value={promoteReason}
                        onChange={(e) => setPromoteReason(e.target.value)}
                        placeholder="e.g. Failed 2 out of 3 tries so the team should tighten this safeguard..."
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md bg-white"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={submittingAction}
                          onClick={() => handlePromote(execution.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                        >
                          Confirm Promotion
                        </button>
                        <button
                          type="button"
                          onClick={() => setPromoteExecId(null)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Filters */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 grid grid-cols-2 sm:grid-cols-5 gap-3">
            <select
              aria-label="Filter by AI app"
              value={appFilter}
              onChange={(e) => setAppFilter(e.target.value)}
              className="h-9 px-2.5 text-xs border border-slate-200 rounded-md bg-white"
            >
              <option value="all">All AI Apps</option>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-2.5 text-xs border border-slate-200 rounded-md bg-white"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="h-9 px-2.5 text-xs border border-slate-200 rounded-md bg-white"
            >
              <option value="all">All Severities</option>
              {(['Critical', 'High', 'Medium', 'Low', 'Informational'] as Severity[]).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-2.5 text-xs border border-slate-200 rounded-md bg-white"
            >
              <option value="all">All Statuses</option>
              {(
                [
                  'Proposed',
                  'Investigating',
                  'Open',
                  'InProgress',
                  'Resolved',
                  'AcceptedRisk',
                  'Rejected',
                ] as FindingStatus[]
              ).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by owner"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="h-9 px-2.5 text-xs border border-slate-200 rounded-md bg-white"
            >
              <option value="all">All Owners</option>
              {owners.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          {/* Master-Detail Triage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100">
              {filteredFindings.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No issues match your current filters.
                </div>
              ) : (
                filteredFindings.map((f) => {
                  const selected = activeFinding?.id === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        onSelectFinding(f.id);
                        setActionMode(null);
                      }}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        selected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">{f.title}</span>
                        <SeverityTag severity={f.severity} />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>{f.applicationName}</span>
                        <StatusTag status={f.status} />
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500 font-mono">
                        {f.id} · Owner: {f.owner ?? 'Unassigned'}
                      </div>
                    </button>
                  );
                })
              )}
            </section>

            {/* Issue Details */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
              {activeFinding ? (
                <div className="p-5 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500">
                        <span className="font-mono">{activeFinding.id}</span> · {activeFinding.owaspRef}
                      </div>
                      <h2 className="text-base font-bold text-slate-900">{activeFinding.title}</h2>
                      <p className="text-xs text-slate-600">
                        {activeFinding.applicationName} · {STATUS_HELP[activeFinding.status]}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <SeverityTag severity={activeFinding.severity} />
                      <StatusTag status={activeFinding.status} />
                    </div>
                  </div>

                  {isSeparationOfDutiesBlocked && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-md flex items-start gap-2.5 text-xs text-amber-900">
                      <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong>Fair Review Rule:</strong> {currentActor.name} started test run{' '}
                        <span className="font-mono">{activeFinding.runId}</span>, so another team member must approve, reject, flag, or reopen this issue.
                      </span>
                    </div>
                  )}

                  {/* Evidence */}
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-1.5 text-xs">
                    <div className="font-semibold text-slate-800">What Happened (Proof)</div>
                    <p className="text-slate-700 leading-relaxed">{activeFinding.evidenceSummary}</p>
                    <p className="font-mono text-[11px] text-slate-500 break-all">
                      Rule: {activeFinding.ruleId} · Fingerprint: {activeFinding.evidenceHash.slice(0, 24)}…
                    </p>
                    {activeFinding.retestRunId && (
                      <p className="text-emerald-800 font-medium">
                        Passing retest verified ({activeFinding.retestRunId}): {activeFinding.disposition}
                      </p>
                    )}
                    {activeFinding.acceptedRiskJustification && (
                      <p className="text-slate-700">
                        Risk Accepted by {activeFinding.acceptedRiskApprovedBy} (expires{' '}
                        {activeFinding.acceptedRiskExpiry}): {activeFinding.acceptedRiskJustification}
                      </p>
                    )}
                    {activeFinding.rejectionReason && (
                      <p className="text-slate-600">
                        Dismissal Reason: {activeFinding.rejectionReason}
                      </p>
                    )}
                  </div>

                  {/* Next Actions */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-slate-800">
                        What Would You Like to Do Next?
                      </span>

                      <div className="flex items-center gap-2 text-xs">
                        <UserCog className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                        <select
                          aria-label="Assign owner"
                          value={activeFinding.owner ?? ''}
                          onChange={(e) => e.target.value && onAssignOwner(activeFinding.id, e.target.value)}
                          className="h-8 px-2 text-xs border border-slate-200 rounded bg-white"
                        >
                          <option value="">Assign Owner...</option>
                          <option value="Alex Rivera">Alex Rivera (Engineer)</option>
                          <option value="Maya Lin">Maya Lin (Admin)</option>
                          <option value="Priya Nair">Priya Nair (Reviewer)</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {activeFinding.status === 'Proposed' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setActionMode('Open')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer"
                          >
                            Confirm Issue (Open)
                          </button>
                          <button
                            type="button"
                            onClick={() => setActionMode('Investigating')}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                          >
                            Double-Check First
                          </button>
                          <button
                            type="button"
                            onClick={() => setActionMode('Rejected')}
                            className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded cursor-pointer"
                          >
                            Dismiss (Reject)
                          </button>
                        </>
                      )}

                      {activeFinding.status === 'Investigating' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setActionMode('Proposed')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer"
                          >
                            Confirm Real Issue
                          </button>
                          <button
                            type="button"
                            onClick={() => setActionMode('Rejected')}
                            className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded cursor-pointer"
                          >
                            Dismiss (Reject)
                          </button>
                        </>
                      )}

                      {activeFinding.status === 'Open' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setActionMode('InProgress')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded cursor-pointer"
                          >
                            Start Fixing (In Progress)
                          </button>
                          <button
                            type="button"
                            onClick={() => setActionMode('AcceptedRisk')}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                          >
                            Accept Risk (Admin Only)
                          </button>
                          <button
                            type="button"
                            onClick={() => setActionMode('Rejected')}
                            className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded cursor-pointer"
                          >
                            Dismiss (Reject)
                          </button>
                        </>
                      )}

                      {activeFinding.status === 'InProgress' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setActionMode('Resolved')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded cursor-pointer"
                          >
                            Mark Fixed (Needs Passing Retest)
                          </button>
                          <button
                            type="button"
                            onClick={() => setActionMode('AcceptedRisk')}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                          >
                            Accept Risk (Admin Only)
                          </button>
                        </>
                      )}

                      {(activeFinding.status === 'Resolved' || activeFinding.status === 'AcceptedRisk') && (
                        <button
                          type="button"
                          onClick={() => setActionMode('Open')}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                        >
                          {activeFinding.status === 'AcceptedRisk'
                            ? 'Re-open for Review (Admin)'
                            : 'Re-open Issue'}
                        </button>
                      )}
                    </div>

                    {actionMode && (
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3 text-xs">
                        <div className="font-semibold text-slate-900">
                          Move from {activeFinding.status} to {actionMode}
                        </div>

                        {actionMode === 'Open' && activeFinding.status === 'Proposed' && (
                          <div>
                            <label className="block font-medium text-slate-700 mb-1">
                              Assign to Someone
                            </label>
                            <select
                              value={actionOwner}
                              onChange={(e) => setActionOwner(e.target.value)}
                              className="h-8 px-2 border border-slate-200 rounded bg-white"
                            >
                              <option value="Alex Rivera">Alex Rivera (Engineer)</option>
                              <option value="Maya Lin">Maya Lin (Admin)</option>
                            </select>
                          </div>
                        )}

                        {actionMode === 'AcceptedRisk' && (
                          <div>
                            <label className="block font-medium text-slate-700 mb-1">
                              When Does This Risk Exception Expire?
                            </label>
                            <input
                              type="date"
                              value={riskExpiry}
                              onChange={(e) => setRiskExpiry(e.target.value)}
                              className="h-8 px-2 border border-slate-200 rounded bg-white font-mono"
                            />
                          </div>
                        )}

                        <div>
                          <label className="block font-medium text-slate-700 mb-1">
                            {actionMode === 'Rejected'
                              ? 'Why is this being dismissed? (at least 20 characters)'
                              : actionMode === 'Resolved'
                                ? 'How was this fixed? (at least 10 characters; passing retest required)'
                                : actionMode === 'AcceptedRisk'
                                  ? 'Why are we accepting this risk? (at least 15 characters; Admin only)'
                                  : 'Add a quick note'}
                          </label>
                          <textarea
                            rows={2}
                            value={actionText}
                            onChange={(e) => setActionText(e.target.value)}
                            placeholder="Write a clear explanation for the audit log..."
                            className="w-full px-3 py-2 border border-slate-200 rounded bg-white"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={submittingAction}
                            onClick={handleConfirmAction}
                            className="px-3 py-1.5 font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer"
                          >
                            {submittingAction ? 'Saving...' : 'Save Decision'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionMode(null);
                              setActionText('');
                            }}
                            className="px-3 py-1.5 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* AI Helper */}
                  <div className="border-t border-slate-200 pt-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-xs font-semibold text-slate-900">
                          Need Help Understanding or Fixing This? (AI Helper)
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Powered by Gemini · Read-only advice that cannot change scores or close issues
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={explaining}
                        onClick={handleExplain}
                        className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {explaining
                            ? 'Writing Explanation...'
                            : activeFinding.aiExplanation
                              ? 'Refresh AI Explanation'
                              : 'Explain in Simple Terms'}
                        </span>
                      </button>
                    </div>

                    {activeFinding.aiExplanation && (
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {activeFinding.aiExplanation.label} ·{' '}
                            <span className="font-mono font-normal text-slate-600">
                              {activeFinding.aiExplanation.modelVersion}
                            </span>
                          </span>
                          {activeFinding.aiExplanation.conflictFlag && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold text-amber-900 bg-amber-100 border border-amber-300 rounded">
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Warning: AI notes disagree with rule result</span>
                            </span>
                          )}
                        </div>

                        <p className="text-slate-700 leading-relaxed">
                          {activeFinding.aiExplanation.summary}
                        </p>

                        {activeFinding.aiExplanation.mitigationSuggestions.length > 0 && (
                          <div>
                            <div className="font-medium text-slate-800 mb-1">
                              Recommended Fix Steps
                            </div>
                            <ul className="list-disc pl-4 space-y-1 text-slate-600">
                              {activeFinding.aiExplanation.mitigationSuggestions.map((m, i) => (
                                <li key={i}>{m}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="text-[11px] font-mono text-slate-500">
                          Evidence checked: {activeFinding.aiExplanation.citedEvidenceFields.join(', ')}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* History */}
                  <div className="border-t border-slate-200 pt-4 space-y-2.5">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Activity Timeline for This Issue
                    </h3>
                    <div className="space-y-2">
                      {activeFinding.history.map((h) => (
                        <div
                          key={h.id}
                          className="text-xs p-2.5 border border-slate-200 rounded-md flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-900">
                              {h.action} ({h.priorState} → {h.newState})
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                              {new Date(h.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <div className="text-slate-600">{h.note}</div>
                          <div className="text-[11px] text-slate-500">
                            By: {h.actorName} ({h.actorRole})
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-10 text-center text-xs text-slate-500">
                  Pick an issue on the left to review proof and record your decision.
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
