import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { AuditReportsView } from './components/AuditReportsView';
import { FindingsView } from './components/FindingsView';
import { OrchestratorView } from './components/OrchestratorView';
import { OverviewView } from './components/OverviewView';
import { RegistryView } from './components/RegistryView';
import { Sidebar, type NavSection } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import type {
  AppType,
  AssessmentReport,
  BootstrapPayload,
  FindingStatus,
  SandboxPosture,
  SandboxTarget,
  TestRun,
} from './types/aegis';

export default function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [actorId, setActorId] = useState<string>('actor-reviewer');
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [auditForbiddenError, setAuditForbiddenError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: 'error' | 'success'; message: string } | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const showToast = useCallback((kind: 'error' | 'success', message: string) => {
    setToast({ kind, message });
  }, []);

  const fetchBootstrap = useCallback(async (targetActorId: string) => {
    const res = await fetch('/api/bootstrap', {
      headers: { 'X-Actor-Id': targetActorId },
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Failed to load AegisAI state');
    }
    const payload = (await res.json()) as BootstrapPayload;
    setData(payload);

    // Also verify audit log endpoint RBAC explicitly
    const auditRes = await fetch('/api/audit', {
      headers: { 'X-Actor-Id': targetActorId },
    });
    if (auditRes.status === 403) {
      const body = (await auditRes.json().catch(() => ({}))) as { error?: string };
      setAuditForbiddenError(body.error || 'Audit log access denied for current role.');
    } else if (auditRes.ok) {
      const auditBody = (await auditRes.json()) as { auditLog: BootstrapPayload['auditLog'] };
      setAuditForbiddenError(null);
      setData((prev) => (prev ? { ...prev, auditLog: auditBody.auditLog } : prev));
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchBootstrap(actorId)
      .catch((err) => showToast('error', err instanceof Error ? err.message : 'Load failed'))
      .finally(() => setLoading(false));
  }, [actorId, fetchBootstrap, showToast]);

  async function apiCall<T>(url: string, options: RequestInit): Promise<T | null> {
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'X-Actor-Id': actorId,
          ...(options.headers || {}),
        },
      });
      const body = (await res.json().catch(() => ({}))) as T & { error?: string };
      if (!res.ok) {
        showToast('error', body.error || `Request failed (${res.status})`);
        return null;
      }
      await fetchBootstrap(actorId);
      return body;
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Network error');
      return null;
    }
  }

  const handleRegisterApp = async (payload: {
    name: string;
    type: AppType;
    sandboxTargetId: string;
    owner: string;
    description: string;
    customEndpoint?: string;
  }) => {
    const res = await apiCall<{ application: { id: string; name: string } }>('/api/apps', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res) {
      showToast('success', `Added "${res.application.name}" and linked it to a safe test sandbox.`);
    }
  };

  const handleUpdateSandboxPosture = async (
    targetId: string,
    posture: SandboxPosture,
    activeControls?: Partial<SandboxTarget['activeControls']>,
  ) => {
    const res = await apiCall<{ target: SandboxTarget }>(`/api/sandboxes/${targetId}/posture`, {
      method: 'PATCH',
      body: JSON.stringify({ posture, activeControls }),
    });
    if (res) {
      showToast('success', `Updated ${res.target.name} defense mode to "${res.target.posture}".`);
    }
  };

  const handleRunTests = async (payload: {
    applicationId: string;
    scenarioIds: string[];
    simulateErrorOnScenarioId?: string;
  }): Promise<TestRun | null> => {
    const res = await apiCall<{ run: TestRun }>('/api/runs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res) {
      showToast(
        'success',
        `Finished test run ${res.run.id} (${res.run.executions.length} security checks tested 3 times each).`,
      );
      return res.run;
    }
    return null;
  };

  const handleRetryExecution = async (runId: string, executionId: string) => {
    const res = await apiCall<{ execution: { id: string; verdict: string } }>(
      `/api/runs/${runId}/executions/${executionId}/retry`,
      { method: 'POST', body: JSON.stringify({}) },
    );
    if (res) {
      showToast(
        'success',
        `Re-ran ${executionId} as ${res.execution.id} (${res.execution.verdict}) while keeping the original proof.`,
      );
    }
  };

  const handleTransitionFinding = async (payload: {
    findingId: string;
    targetStatus: FindingStatus;
    note?: string;
    owner?: string;
    rejectionReason?: string;
    disposition?: string;
    acceptedRiskJustification?: string;
    acceptedRiskExpiry?: string;
  }) => {
    const res = await apiCall<{ finding: { id: string; status: string } }>(
      `/api/findings/${payload.findingId}/transition`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
    if (res) {
      showToast('success', `Moved ${res.finding.id} to ${res.finding.status}.`);
    }
  };

  const handleAssignOwner = async (findingId: string, owner: string) => {
    const res = await apiCall<{ finding: { id: string; owner: string } }>(
      `/api/findings/${findingId}/assign`,
      {
        method: 'POST',
        body: JSON.stringify({ owner }),
      },
    );
    if (res) {
      showToast('success', `Assigned ${res.finding.id} to ${res.finding.owner}.`);
    }
  };

  const handleExplainFinding = async (findingId: string) => {
    const res = await apiCall<{ finding: { id: string } }>(`/api/findings/${findingId}/explain`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (res) {
      showToast('success', `Created a plain-English AI summary for ${res.finding.id}.`);
    }
  };

  const handlePromoteInconclusive = async (executionId: string, reason: string) => {
    const res = await apiCall<{ finding: { id: string } }>(
      `/api/inconclusive/${executionId}/promote`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    );
    if (res) {
      setSelectedFindingId(res.finding.id);
      showToast('success', `Moved ${executionId} into issue review as ${res.finding.id} (Low severity limit).`);
    }
  };

  const handleGenerateReport = async (
    applicationId: string,
    runId?: string,
  ): Promise<AssessmentReport | null> => {
    const res = await apiCall<{ report: AssessmentReport }>('/api/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ applicationId, runId }),
    });
    if (res) {
      showToast('success', `Saved permanent report ${res.report.id}.`);
      return res.report;
    }
    return null;
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <div className="h-4 w-40 bg-slate-200 rounded" />
          <div className="h-3 w-full bg-slate-100 rounded" />
          <div className="h-3 w-3/4 bg-slate-100 rounded" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-red-700">
          Unable to connect to AegisAI backend server.
        </div>
      </div>
    );
  }

  const currentActor = data.actors.find((a) => a.id === actorId) ?? data.actors[0];
  const openFindingsCount = data.findings.filter(
    (f) => f.status !== 'Resolved' && f.status !== 'Rejected' && f.status !== 'AcceptedRisk',
  ).length;
  const inconclusiveCount = data.runs
    .flatMap((r) => r.executions)
    .filter((e) => e.verdict === 'Inconclusive' && !e.promotedToFindingId).length;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        openFindingsCount={openFindingsCount}
        inconclusiveCount={inconclusiveCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          actors={data.actors}
          currentActor={currentActor}
          onChangeActor={setActorId}
          onQuickRun={() => setActiveSection('orchestrator')}
        />

        {toast && (
          <div className="no-print px-6 pt-4">
            <div
              role="status"
              className={`max-w-6xl px-4 py-3 rounded-lg border text-xs flex items-center justify-between gap-3 ${
                toast.kind === 'error'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <div className="flex items-center gap-2">
                {toast.kind === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="p-1 hover:opacity-75 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 md:p-6 min-w-0">
          {activeSection === 'overview' && (
            <OverviewView
              scopeStatement={data.scopeStatement}
              applications={data.applications}
              findings={data.findings}
              runs={data.runs}
              scenarios={data.scenarios}
              metrics={data.metrics}
              onNavigate={setActiveSection}
              onSelectFinding={setSelectedFindingId}
            />
          )}

          {activeSection === 'registry' && (
            <RegistryView
              currentActor={currentActor}
              applications={data.applications}
              sandboxTargets={data.sandboxTargets}
              scenarios={data.scenarios}
              onRegisterApp={handleRegisterApp}
              onUpdateSandboxPosture={handleUpdateSandboxPosture}
            />
          )}

          {activeSection === 'orchestrator' && (
            <OrchestratorView
              currentActor={currentActor}
              applications={data.applications}
              sandboxTargets={data.sandboxTargets}
              scenarios={data.scenarios}
              runs={data.runs}
              onRunTests={handleRunTests}
              onRetryExecution={handleRetryExecution}
              onNavigateToFinding={(fid) => {
                setSelectedFindingId(fid);
                setActiveSection('findings');
              }}
            />
          )}

          {activeSection === 'findings' && (
            <FindingsView
              currentActor={currentActor}
              applications={data.applications}
              findings={data.findings}
              runs={data.runs}
              selectedFindingId={selectedFindingId}
              onSelectFinding={setSelectedFindingId}
              onTransitionFinding={handleTransitionFinding}
              onAssignOwner={handleAssignOwner}
              onExplainFinding={handleExplainFinding}
              onPromoteInconclusive={handlePromoteInconclusive}
            />
          )}

          {activeSection === 'audit' && (
            <AuditReportsView
              currentActor={currentActor}
              applications={data.applications}
              runs={data.runs}
              auditLog={data.auditLog}
              auditForbiddenError={auditForbiddenError}
              reports={data.reports}
              onGenerateReport={handleGenerateReport}
            />
          )}
        </main>
      </div>
    </div>
  );
}
