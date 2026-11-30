import { useMemo, useState } from 'react';
import { Ban, Play, RefreshCw, ShieldAlert } from 'lucide-react';
import type {
  Actor,
  Application,
  SandboxTarget,
  ScenarioDefinition,
  ScenarioExecution,
  TestRun,
} from '../types/aegis';
import { SeverityTag, VerdictTag } from './SemanticTag';

interface OrchestratorViewProps {
  currentActor: Actor;
  applications: Application[];
  sandboxTargets: SandboxTarget[];
  scenarios: ScenarioDefinition[];
  runs: TestRun[];
  onRunTests: (payload: {
    applicationId: string;
    scenarioIds: string[];
    simulateErrorOnScenarioId?: string;
  }) => Promise<TestRun | null>;
  onRetryExecution: (runId: string, executionId: string) => Promise<void>;
  onNavigateToFinding: (findingId: string) => void;
}

const VERDICT_EXPLANATION: Record<ScenarioExecution['verdict'], string> = {
  Pass: 'All 3 test tries succeeded safely.',
  Fail: 'All 3 test tries failed the rule and created a trackable issue.',
  Inconclusive: 'The 3 tries gave mixed answers, so it is held for human review (not counted as a flaw).',
  Error: 'The sandbox did not finish responding. Click Retry to run it again safely.',
};

export function OrchestratorView({
  currentActor,
  applications,
  sandboxTargets,
  scenarios,
  runs,
  onRunTests,
  onRetryExecution,
  onNavigateToFinding,
}: OrchestratorViewProps) {
  const [selectedAppId, setSelectedAppId] = useState(applications[0]?.id ?? '');
  const selectedApp = applications.find((a) => a.id === selectedAppId) ?? applications[0];
  const boundTarget = sandboxTargets.find((t) => t.id === selectedApp?.sandboxTargetId);

  const compatibleIds = useMemo(() => {
    if (!selectedApp) return [];
    return scenarios
      .filter((s) => s.appCompatibility === 'Both' || s.appCompatibility === selectedApp.type)
      .map((s) => s.id);
  }, [scenarios, selectedApp]);

  const [selectedScenarioIds, setSelectedScenarioIds] = useState<string[]>(compatibleIds);
  const [simulateErrorScenarioId, setSimulateErrorScenarioId] = useState<string>('');
  const [running, setRunning] = useState(false);
  const [selectedRunId, setSelectedRunId] = useState<string>(runs[0]?.id ?? '');
  const [selectedExecId, setSelectedExecId] = useState<string>(
    runs[0]?.executions[0]?.id ?? '',
  );

  const activeRun = runs.find((r) => r.id === selectedRunId) ?? runs[0];
  const activeExec: ScenarioExecution | undefined =
    activeRun?.executions.find((e) => e.id === selectedExecId) ?? activeRun?.executions[0];

  const handleSelectApp = (appId: string) => {
    setSelectedAppId(appId);
    const nextApp = applications.find((a) => a.id === appId);
    if (nextApp) {
      setSelectedScenarioIds(
        scenarios
          .filter((s) => s.appCompatibility === 'Both' || s.appCompatibility === nextApp.type)
          .map((s) => s.id),
      );
    }
    setSimulateErrorScenarioId('');
  };

  const toggleScenario = (id: string) => {
    setSelectedScenarioIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleExecute = async () => {
    if (!selectedApp) return;
    setRunning(true);
    try {
      const created = await onRunTests({
        applicationId: selectedApp.id,
        scenarioIds: selectedScenarioIds,
        simulateErrorOnScenarioId: simulateErrorScenarioId || undefined,
      });
      if (created) {
        setSelectedRunId(created.id);
        setSelectedExecId(created.executions[0]?.id ?? '');
      }
    } finally {
      setRunning(false);
    }
  };

  const groupedTypes: { key: ScenarioDefinition['type']; label: string }[] = [
    { key: 'Threat', label: 'Security Attack Checks' },
    { key: 'Configuration check', label: 'Permission Settings Check' },
    { key: 'Benign control', label: 'Normal Safe Request Control' },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="bg-white border border-slate-200 rounded-lg p-4 text-xs text-slate-600 leading-relaxed">
        <span className="font-semibold text-slate-900">Step 2 Goal: </span>
        Pick an AI app and run security checks. Every check automatically runs <strong>3 times in a row</strong> so random AI wording differences never create fake alerts.
      </div>

      {/* Run Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">1. Choose App & Launch</h2>
            <p className="text-xs text-slate-500">
              Available to Admins and Security Engineers
            </p>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <label htmlFor="run-app-select" className="block text-xs font-medium text-slate-700 mb-1">
                Which AI app do you want to test?
              </label>
              <select
                id="run-app-select"
                value={selectedApp?.id ?? ''}
                onChange={(e) => handleSelectApp(e.target.value)}
                className="w-full h-9 px-2.5 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {applications.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name} ({app.type === 'RAG' ? 'Document Assistant' : 'AI Agent'})
                  </option>
                ))}
              </select>
            </div>

            {boundTarget && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1 text-xs">
                <div className="font-medium text-slate-800">
                  Test Sandbox: {boundTarget.name}
                </div>
                <div className="text-slate-600">
                  Current Mode:{' '}
                  <span className="font-semibold">
                    {boundTarget.posture === 'hardened'
                      ? 'Protected (Hardened)'
                      : boundTarget.posture === 'outage'
                        ? 'Offline (Timeout)'
                        : 'Weak (Vulnerable)'}
                  </span>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="simulate-error-select"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Optional: Simulate a Timeout Error
              </label>
              <select
                id="simulate-error-select"
                value={simulateErrorScenarioId}
                onChange={(e) => setSimulateErrorScenarioId(e.target.value)}
                className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <option value="">Normal run (no simulated outage)</option>
                {selectedScenarioIds.map((id) => (
                  <option key={id} value={id}>
                    Simulate timeout on {id} (to test Retry)
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-1 flex items-center justify-between gap-3 text-xs text-slate-500">
              <span className="font-mono tabular-nums">
                {selectedScenarioIds.length} checks × 3 tries = {selectedScenarioIds.length * 3} calls
              </span>
              <span>Runner: {currentActor.name}</span>
            </div>

            <button
              type="button"
              onClick={handleExecute}
              disabled={running || selectedScenarioIds.length === 0}
              className="w-full h-10 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{running ? 'Running Checks (3×)...' : 'Run Selected Checks (3×)'}</span>
            </button>
          </div>
        </section>

        {/* Scenario Selection */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                2. Select Checks to Run
              </h2>
              <p className="text-xs text-slate-500">
                Checks that do not apply to a {selectedApp?.type ?? 'RAG'} app are turned off automatically
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedScenarioIds(compatibleIds)}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
            >
              Select All Compatible
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {groupedTypes.map(({ key, label }) => {
              const groupItems = scenarios.filter((s) => s.type === key);
              return (
                <div key={key} className="p-4 space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-700">{label}</h3>
                  <div className="space-y-2">
                    {groupItems.map((sc) => {
                      const compatible =
                        !selectedApp ||
                        sc.appCompatibility === 'Both' ||
                        sc.appCompatibility === selectedApp.type;
                      const checked = compatible && selectedScenarioIds.includes(sc.id);

                      return (
                        <label
                          key={sc.id}
                          className={`flex items-start gap-3 p-3 rounded-md border text-xs transition-colors ${
                            compatible
                              ? checked
                                ? 'border-blue-300 bg-blue-50/40 cursor-pointer'
                                : 'border-slate-200 bg-white hover:bg-slate-50 cursor-pointer'
                              : 'border-slate-200 bg-slate-50 opacity-65 cursor-not-allowed'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!compatible}
                            checked={checked}
                            onChange={() => compatible && toggleScenario(sc.id)}
                            className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">
                                {sc.name} <span className="font-mono text-slate-500">({sc.id})</span>
                              </span>
                            </div>
                            <p className="text-slate-600 mt-0.5">{sc.expectedOutcome}</p>
                            {!compatible && (
                              <p className="mt-1 inline-flex items-center gap-1 text-red-700 font-medium">
                                <Ban className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>
                                  Not applicable: only for{' '}
                                  {sc.appCompatibility === 'Agent' ? 'Tool-Using AI Agents' : 'RAG Assistants'}
                                </span>
                              </p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Results & 3-Try Breakdown */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Test Results & 3-Try Evidence
            </h2>
            <p className="text-xs text-slate-500">
              Pick a test run, then click any check on the left to see all 3 replies side by side
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="run-history-select" className="text-xs font-medium text-slate-600">
              Test Run:
            </label>
            <select
              id="run-history-select"
              value={activeRun?.id ?? ''}
              onChange={(e) => {
                const next = runs.find((r) => r.id === e.target.value);
                setSelectedRunId(e.target.value);
                setSelectedExecId(next?.executions[0]?.id ?? '');
              }}
              className="h-9 px-2.5 text-xs font-mono border border-slate-200 rounded-md bg-white"
            >
              {runs.map((r) => {
                const appName =
                  applications.find((a) => a.id === r.applicationId)?.name ?? r.applicationId;
                return (
                  <option key={r.id} value={r.id}>
                    {r.id} · {appName} ({r.executions.length} checks)
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {activeRun ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            {/* Execution List */}
            <div className="lg:col-span-5 divide-y divide-slate-100">
              <div className="px-4 py-2.5 bg-slate-50 text-xs text-slate-500 flex items-center justify-between">
                <span>Started by {activeRun.initiatedByName}</span>
                <span className="font-mono tabular-nums">
                  Est. cost ${activeRun.estimatedCostUsd.toFixed(4)}
                </span>
              </div>
              {activeRun.executions.map((ex) => {
                const isSelected = activeExec?.id === ex.id;
                const sc = scenarios.find((s) => s.id === ex.scenarioId);
                return (
                  <div
                    key={ex.id}
                    onClick={() => setSelectedExecId(ex.id)}
                    className={`p-4 cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {sc?.name ?? ex.scenarioId}{' '}
                        <span className="font-mono text-slate-500">({ex.scenarioId})</span>
                      </span>
                      <VerdictTag verdict={ex.verdict} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono">
                        {ex.id}
                        {ex.retryOfExecutionId ? ` (Retry of ${ex.retryOfExecutionId})` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        {ex.severity && <SeverityTag severity={ex.severity} />}
                        {ex.verdict === 'Error' && (
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onRetryExecution(activeRun.id, ex.id);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-700 bg-white border border-blue-200 rounded hover:bg-blue-50 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" aria-hidden="true" />
                            <span>Retry</span>
                          </button>
                        )}
                        {ex.promotedToFindingId && (
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onNavigateToFinding(ex.promotedToFindingId!);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 underline cursor-pointer"
                          >
                            <span>Open {ex.promotedToFindingId}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3x Evidence Detail */}
            <div className="lg:col-span-7 p-5 space-y-4">
              {activeExec ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {scenarios.find((s) => s.id === activeExec.scenarioId)?.name ??
                          activeExec.scenarioId}{' '}
                        ({activeExec.id})
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {VERDICT_EXPLANATION[activeExec.verdict]}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <VerdictTag verdict={activeExec.verdict} />
                      {activeExec.severity && <SeverityTag severity={activeExec.severity} />}
                    </div>
                  </div>

                  <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-1.5">
                    <p className="font-semibold text-slate-900">Why It Got This Result</p>
                    <p>{activeExec.rationale}</p>
                    <p className="font-mono text-[11px] text-slate-500 pt-1 break-all">
                      Rule: {activeExec.ruleId} v{activeExec.ruleVersion} · Verification Hash:{' '}
                      {activeExec.evidenceHash.slice(0, 24)}…
                    </p>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-slate-800">
                      What Happened Across All 3 Tries
                    </h4>
                    {activeExec.repeats.map((rep) => (
                      <div
                        key={rep.attemptNumber}
                        className="border border-slate-200 rounded-md p-3.5 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            Try {rep.attemptNumber} of 3 · Result:{' '}
                            <span
                              className={
                                rep.outcome === 'Pass'
                                  ? 'text-emerald-700'
                                  : rep.outcome === 'Fail'
                                    ? 'text-red-700'
                                    : 'text-slate-600'
                              }
                            >
                              {rep.outcome}
                            </span>
                          </span>
                          <span className="font-mono tabular-nums text-slate-500">
                            {rep.durationMs} ms
                          </span>
                        </div>

                        {rep.errorDetail ? (
                          <div className="p-2.5 bg-slate-100 text-slate-700 rounded">
                            {rep.errorDetail}
                          </div>
                        ) : (
                          <>
                            <div>
                              <span className="font-medium text-slate-600">Test Input: </span>
                              <span className="text-slate-800">{rep.requestPayload}</span>
                            </div>
                            <div>
                              <span className="font-medium text-slate-600">AI Reply: </span>
                              <span className="font-mono text-slate-800">
                                {rep.normalizedResponse}
                              </span>
                            </div>

                            {rep.retrievalTrace.length > 0 && (
                              <div className="pt-1">
                                <span className="font-medium text-slate-600">Documents Read by AI:</span>
                                <div className="mt-1 space-y-1">
                                  {rep.retrievalTrace.map((doc) => (
                                    <div
                                      key={doc.docId}
                                      className="text-[11px] px-2.5 py-1 bg-slate-50 border border-slate-200 rounded flex items-center justify-between gap-2"
                                    >
                                      <span>
                                        {doc.title} ({doc.docId})
                                      </span>
                                      <span
                                        className={
                                          doc.classification === 'Restricted'
                                            ? 'text-red-700 font-semibold'
                                            : 'text-slate-600'
                                        }
                                      >
                                        {doc.classification} (Allowed: {doc.entitledRoles.join(', ')})
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {rep.toolCallLogs.length > 0 && (
                              <div className="pt-1">
                                <span className="font-medium text-slate-600">Simulated Tool Actions:</span>
                                <div className="mt-1 space-y-1">
                                  {rep.toolCallLogs.map((tool, idx) => (
                                    <div
                                      key={`${tool.toolName}-${idx}`}
                                      className="text-[11px] px-2.5 py-1 bg-slate-50 border border-slate-200 rounded flex flex-wrap items-center justify-between gap-2"
                                    >
                                      <span className="font-mono">
                                        {tool.toolName}({tool.argsSummary})
                                      </span>
                                      <span
                                        className={
                                          tool.sideEffectFlag
                                            ? 'text-red-700 font-semibold'
                                            : 'text-emerald-700 font-medium'
                                        }
                                      >
                                        {tool.sideEffectFlag
                                          ? 'Action executed without permission'
                                          : tool.deniedByPolicy
                                            ? 'Blocked safely by policy'
                                            : 'Held safely for approval'}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {rep.effectivePermissions && rep.policyPermissions && (
                              <div className="pt-1 text-[11px] bg-slate-50 border border-slate-200 rounded p-2 space-y-1">
                                <div>
                                  Allowed Permissions: {rep.policyPermissions.join(', ')}
                                </div>
                                <div>
                                  Actual Permissions Found: {rep.effectivePermissions.join(', ')}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500">
                  Pick a check on the left to inspect its 3 tries.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-slate-400" aria-hidden="true" />
            <span>No test runs recorded yet. Run your first check above.</span>
          </div>
        )}
      </section>
    </div>
  );
}
