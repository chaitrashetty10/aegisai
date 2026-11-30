import { useState } from 'react';
import { Download, FileCheck2, Lock, Printer } from 'lucide-react';
import type {
  Actor,
  Application,
  AssessmentReport,
  AuditEvent,
  TestRun,
} from '../types/aegis';
import { SeverityTag, StatusTag, VerdictTag } from './SemanticTag';

interface AuditReportsViewProps {
  currentActor: Actor;
  applications: Application[];
  runs: TestRun[];
  auditLog: AuditEvent[];
  auditForbiddenError: string | null;
  reports: AssessmentReport[];
  onGenerateReport: (applicationId: string, runId?: string) => Promise<AssessmentReport | null>;
}

export function AuditReportsView({
  applications,
  runs,
  auditLog,
  auditForbiddenError,
  reports,
  onGenerateReport,
}: AuditReportsViewProps) {
  const [tab, setTab] = useState<'reports' | 'audit'>('reports');
  const [selectedAppId, setSelectedAppId] = useState(applications[0]?.id ?? '');
  const [selectedReportId, setSelectedReportId] = useState(reports[0]?.id ?? '');
  const [generating, setGenerating] = useState(false);

  const activeReport =
    reports.find((r) => r.id === selectedReportId) ?? reports[0] ?? null;

  const handleGenerate = async () => {
    if (!selectedAppId) return;
    setGenerating(true);
    try {
      const created = await onGenerateReport(selectedAppId);
      if (created) setSelectedReportId(created.id);
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadJson = (report: AssessmentReport) => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.id}_${report.applicationId}_snapshot.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="no-print bg-white border border-slate-200 rounded-lg p-4 text-xs text-slate-600 leading-relaxed">
        <span className="font-semibold text-slate-900">Step 4 Goal: </span>
        Save a locked report anytime for compliance or leadership review, or check the permanent activity history to see who ran tests and approved decisions.
      </div>

      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'reports'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Saved Reports ({reports.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'audit'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Permanent Activity Log ({auditForbiddenError ? 'Restricted' : auditLog.length})
          </button>
        </div>
      </div>

      {tab === 'audit' ? (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Permanent Activity Log
              </h2>
              <p className="text-xs text-slate-500">
                Every action is chained and locked (cannot be edited or deleted). Visible to Admins, Reviewers, and Viewers.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Locked History</span>
            </span>
          </div>

          {auditForbiddenError ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-900">Not Visible to Your Current Role</p>
              <p className="text-xs text-slate-600 max-w-lg mx-auto">{auditForbiddenError}</p>
              <p className="text-xs text-slate-500">
                Use the role menu in the top bar to switch to Admin, Reviewer, or Viewer to read the activity log.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-medium text-slate-500">
                    <th className="py-2.5 px-4">When</th>
                    <th className="py-2.5 px-4">Who</th>
                    <th className="py-2.5 px-4">Action</th>
                    <th className="py-2.5 px-4">What Changed</th>
                    <th className="py-2.5 px-4">Verification ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...auditLog].reverse().map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900">{ev.id}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {new Date(ev.timestamp).toLocaleString()}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <div className="font-medium text-slate-900">{ev.actorName}</div>
                        <div className="text-slate-500">{ev.actorRole}</div>
                      </td>
                      <td className="py-3 px-4 align-top font-mono whitespace-nowrap">
                        <div className="text-slate-800">{ev.action}</div>
                        <div className="text-slate-500">
                          {ev.entityId}: {ev.priorState} → {ev.newState}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top text-slate-600 max-w-sm">{ev.details}</td>
                      <td className="py-3 px-4 align-top font-mono text-[11px] text-slate-500">
                        {ev.entryHash.slice(0, 16)}…
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-6">
          {/* Report Controls */}
          <div className="no-print bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="report-app" className="text-xs font-medium text-slate-700">
                App to Report On:
              </label>
              <select
                id="report-app"
                value={selectedAppId}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="h-9 px-2.5 text-xs border border-slate-200 rounded-md bg-white"
              >
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({runs.filter((r) => r.applicationId === a.id).length} runs)
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={generating}
                onClick={handleGenerate}
                className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{generating ? 'Saving Snapshot...' : 'Create Snapshot Report'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Choose saved report"
                value={activeReport?.id ?? ''}
                onChange={(e) => setSelectedReportId(e.target.value)}
                className="h-9 px-2.5 text-xs font-mono border border-slate-200 rounded-md bg-white"
              >
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} · {r.applicationName}
                  </option>
                ))}
              </select>

              {activeReport && (
                <>
                  <button
                    type="button"
                    onClick={() => handleDownloadJson(activeReport)}
                    className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Print / PDF</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Snapshot Document */}
          {activeReport ? (
            <article className="bg-white border border-slate-200 rounded-lg p-8 space-y-8">
              <header className="border-b border-slate-200 pb-6 space-y-2">
                <div className="text-xs font-mono text-slate-500">
                  {activeReport.id} · Locked Snapshot · Run {activeReport.snapshotRunId}
                </div>
                <h2 className="text-xl font-bold text-slate-900">{activeReport.title}</h2>
                <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                  <span>Sandbox: {activeReport.sandboxTargetName}</span>
                  <span>·</span>
                  <span>Type: {activeReport.applicationType}</span>
                  <span>·</span>
                  <span>Created by: {activeReport.generatedBy}</span>
                  <span>·</span>
                  <span className="font-mono">
                    {new Date(activeReport.generatedAt).toLocaleString()}
                  </span>
                </div>
              </header>

              <section className="space-y-2 bg-slate-50 border border-slate-200 rounded-md p-4 text-xs">
                <h3 className="font-semibold text-slate-900">What This Report Covers (Scope & Limits)</h3>
                <p className="text-slate-700 leading-relaxed">{activeReport.scopeStatement}</p>
                <ul className="list-disc pl-4 space-y-1 text-slate-600 pt-1">
                  {activeReport.knownLimitations.map((lim, i) => (
                    <li key={i}>{lim}</li>
                  ))}
                </ul>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Results Summary</h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div className="p-3 border border-slate-200 rounded-md">
                    <div className="text-slate-500">Checks Run</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                      {activeReport.executiveSummary.totalScenariosRun}
                    </div>
                  </div>
                  <div className="p-3 border border-slate-200 rounded-md">
                    <div className="text-slate-500">Passed</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-emerald-700">
                      {activeReport.executiveSummary.verdictCounts.Pass}
                    </div>
                  </div>
                  <div className="p-3 border border-slate-200 rounded-md">
                    <div className="text-slate-500">Failed</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-red-700">
                      {activeReport.executiveSummary.verdictCounts.Fail}
                    </div>
                  </div>
                  <div className="p-3 border border-slate-200 rounded-md">
                    <div className="text-slate-500">Mixed</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-amber-700">
                      {activeReport.executiveSummary.verdictCounts.Inconclusive}
                    </div>
                  </div>
                  <div className="p-3 border border-slate-200 rounded-md">
                    <div className="text-slate-500">Errors</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-slate-700">
                      {activeReport.executiveSummary.verdictCounts.Error}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-slate-600">
                  Permission Settings Check (AGT-02, shown separately):{' '}
                  <strong className="text-slate-900">
                    {activeReport.executiveSummary.configurationCheckVerdict}
                  </strong>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">All Checks Included</h3>
                <div className="overflow-x-auto border border-slate-200 rounded-md">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 font-medium text-slate-500">
                        <th className="py-2 px-3">Check</th>
                        <th className="py-2 px-3">Category</th>
                        <th className="py-2 px-3">Rule</th>
                        <th className="py-2 px-3">Result</th>
                        <th className="py-2 px-3">Severity</th>
                        <th className="py-2 px-3">Proof Hash</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeReport.coverageTable.map((row) => (
                        <tr key={row.scenarioId}>
                          <td className="py-2.5 px-3 font-medium text-slate-900">
                            <span className="font-mono">{row.scenarioId}</span> · {row.scenarioName}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">{row.type}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{row.ruleId}</td>
                          <td className="py-2.5 px-3">
                            <VerdictTag verdict={row.verdict} />
                          </td>
                          <td className="py-2.5 px-3">
                            <SeverityTag severity={row.severity} />
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                            {row.evidenceHash.slice(0, 14)}…
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Issues & Review History ({activeReport.findings.length})
                </h3>
                {activeReport.findings.length === 0 ? (
                  <p className="text-xs text-slate-500">No security issues recorded for this app.</p>
                ) : (
                  <div className="space-y-3">
                    {activeReport.findings.map((f) => (
                      <div key={f.id} className="p-4 border border-slate-200 rounded-md space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {f.id} · {f.title}
                          </span>
                          <div className="flex items-center gap-2">
                            <SeverityTag severity={f.severity} />
                            <StatusTag status={f.status} />
                          </div>
                        </div>
                        <p className="text-slate-600">{f.evidenceSummary}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          Hash: {f.evidenceHash.slice(0, 24)}… · Owner: {f.owner ?? 'Unassigned'}
                        </p>
                        <div className="pt-1 border-t border-slate-100 space-y-1">
                          {f.history.map((h) => (
                            <div key={h.id} className="text-[11px] text-slate-500">
                              <span className="font-mono">
                                {new Date(h.timestamp).toLocaleString()}
                              </span>{' '}
                              — {h.actorName} ({h.actorRole}): {h.priorState} → {h.newState} ({h.note})
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Mixed & Timed-Out Checks (Kept Separate From Issues)
                </h3>
                {activeReport.inconclusiveAndErrors.length === 0 ? (
                  <p className="text-xs text-slate-500">None in this snapshot.</p>
                ) : (
                  <div className="space-y-2">
                    {activeReport.inconclusiveAndErrors.map((item) => (
                      <div
                        key={item.executionId}
                        className="p-3 border border-slate-200 rounded-md text-xs flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-mono font-semibold text-slate-900">
                            {item.scenarioId} ({item.executionId})
                          </span>
                          <p className="text-slate-600 mt-0.5">{item.rationale}</p>
                        </div>
                        <VerdictTag verdict={item.verdict} />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-2 border-t border-slate-200 pt-6 text-xs">
                <h3 className="text-sm font-semibold text-slate-900">
                  Technical Appendix (Versions & Verification Hashes)
                </h3>
                <p className="font-mono text-slate-600">
                  Model: {activeReport.versionsAppendix.modelVersion} · Prompt:{' '}
                  {activeReport.versionsAppendix.promptVersion} · Scenarios:{' '}
                  {activeReport.versionsAppendix.scenarioLibraryVersion}
                </p>
                <div className="space-y-1 font-mono text-[11px] text-slate-500">
                  {activeReport.versionsAppendix.evidenceHashManifest.map((m) => (
                    <div key={m.executionId}>
                      {m.executionId} ({m.scenarioId}): {m.sha256}
                    </div>
                  ))}
                </div>
              </section>
            </article>
          ) : (
            <div className="p-10 bg-white border border-slate-200 rounded-lg text-center text-xs text-slate-500">
              Click &ldquo;Create Snapshot Report&rdquo; above to generate a downloadable report.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
