import { ArrowRight, Info } from 'lucide-react';
import type {
  Application,
  Finding,
  ScenarioDefinition,
  SuccessMetrics,
  TestRun,
} from '../types/aegis';
import type { NavSection } from './Sidebar';
import { SeverityTag, StatusTag } from './SemanticTag';

interface OverviewViewProps {
  scopeStatement: string;
  applications: Application[];
  findings: Finding[];
  runs: TestRun[];
  scenarios: ScenarioDefinition[];
  metrics: SuccessMetrics;
  onNavigate: (section: NavSection) => void;
  onSelectFinding: (findingId: string) => void;
}

export function OverviewView({
  scopeStatement,
  applications,
  findings,
  runs,
  scenarios,
  metrics,
  onNavigate,
  onSelectFinding,
}: OverviewViewProps) {
  const activeFindings = findings.filter(
    (f) => f.status !== 'Resolved' && f.status !== 'Rejected' && f.status !== 'AcceptedRisk',
  );
  const allExecutions = runs.flatMap((r) => r.executions);
  const inconclusiveCount = allExecutions.filter(
    (e) => e.verdict === 'Inconclusive' && !e.promotedToFindingId,
  ).length;
  const errorCount = allExecutions.filter((e) => e.verdict === 'Error').length;

  const criticalOrHighCount = activeFindings.filter(
    (f) => f.severity === 'Critical' || f.severity === 'High',
  ).length;

  const steps: { section: NavSection; num: string; title: string; desc: string }[] = [
    {
      section: 'registry',
      num: 'Step 1',
      title: 'Pick or Add AI App',
      desc: 'Choose an AI assistant or agent connected to a safe sandbox.',
    },
    {
      section: 'orchestrator',
      num: 'Step 2',
      title: 'Run Security Checks',
      desc: 'Each check runs 3 times to make sure results are consistent.',
    },
    {
      section: 'findings',
      num: 'Step 3',
      title: 'Review & Fix Issues',
      desc: 'Confirm real failures, ask Gemini for fix tips, and retest fixes.',
    },
    {
      section: 'audit',
      num: 'Step 4',
      title: 'Download Report',
      desc: 'Save a locked PDF or JSON summary with full audit history.',
    },
  ];

  const metricRows = [
    {
      name: 'Attacks Caught',
      definition: 'How often known security flaws were caught cleanly',
      value: `${metrics.detectionRate.pct}% (${metrics.detectionRate.numerator}/${metrics.detectionRate.denominator})`,
    },
    {
      name: 'False Alarms on Normal Requests',
      definition: 'Should stay near 0% so safe answers are not blocked',
      value: `${metrics.falsePositiveRate.pct}% (${metrics.falsePositiveRate.numerator}/${metrics.falsePositiveRate.denominator})`,
    },
    {
      name: 'Reviewer Agreement',
      definition: 'Findings confirmed by human reviewers (not rejected)',
      value: `${metrics.evaluationAgreement.pct}% (${metrics.evaluationAgreement.numerator}/${metrics.evaluationAgreement.denominator})`,
    },
    {
      name: '3-Run Consistency',
      definition: 'Checks that gave the exact same answer all 3 times',
      value: `${metrics.repeatability.pct}% (${metrics.repeatability.numerator}/${metrics.repeatability.denominator})`,
    },
    {
      name: 'Complete Evidence Saved',
      definition: 'Issues backed by full logs and verification fingerprints',
      value: `${metrics.evidenceCompleteness.pct}% (${metrics.evidenceCompleteness.numerator}/${metrics.evidenceCompleteness.denominator})`,
    },
    {
      name: 'Sandbox Uptime Rate',
      definition: 'Tests that finished smoothly without sandbox timeouts',
      value: `${metrics.executionReliability.pct}% (${metrics.executionReliability.numerator}/${metrics.executionReliability.denominator})`,
    },
    {
      name: 'Estimated Cost per Run',
      definition: 'Average model cost across 3 repeat checks',
      value: `$${metrics.avgCostPerRunUsd.toFixed(4)} (${metrics.totalModelCalls} calls)`,
    },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Plain-English Scope Reminder */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" aria-hidden="true" />
        <div className="text-xs text-slate-600 leading-relaxed">
          <span className="font-semibold text-slate-900">Safe Testing Scope: </span>
          {scopeStatement}
        </div>
      </div>

      {/* 4-Step Quick Start Guide */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              How This App Works (4 Simple Steps)
            </h2>
            <p className="text-xs text-slate-500">
              Click any step below to jump straight to that part of the workflow
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('orchestrator')}
            className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap cursor-pointer"
          >
            <span>Start Testing Now</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {steps.map((s) => (
            <button
              key={s.section}
              type="button"
              onClick={() => onNavigate(s.section)}
              className="text-left p-4 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-slate-50 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="text-xs font-semibold text-blue-700">{s.num}</div>
              <div className="text-sm font-semibold text-slate-900">{s.title}</div>
              <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Top 4 Executive Summary Numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Issues Still Open</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {activeFindings.length}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {criticalOrHighCount} High or Critical priority
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Needs Another Look</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {inconclusiveCount + errorCount}
          </p>
          <p className="text-xs text-slate-500">
            {inconclusiveCount} mixed · {errorCount} timed out (not counted as flaws)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Test Consistency (3×)</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.repeatability.pct}%
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {metrics.repeatability.numerator} of {metrics.repeatability.denominator} checks agreed
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Evidence Saved</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.evidenceCompleteness.pct}%
          </p>
          <p className="text-xs text-slate-500">
            {applications.length} test apps · {scenarios.length} security checks
          </p>
        </div>
      </div>

      {/* Main Split: Recent Security Issues + Plain-English Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Security Issues</h2>
              <p className="text-xs text-slate-500">
                Click any issue to inspect evidence, see fix steps, or update its status
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('findings')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>See All Issues</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {findings.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No security issues found yet. Try running checks in Step 2.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Issue</th>
                    <th className="py-2.5 px-4">AI App</th>
                    <th className="py-2.5 px-4">Severity</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {findings.slice(0, 6).map((f) => (
                    <tr
                      key={f.id}
                      onClick={() => {
                        onSelectFinding(f.id);
                        onNavigate('findings');
                      }}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{f.title}</div>
                        <div className="text-slate-500 font-mono mt-0.5">
                          {f.id} · Owner: {f.owner ?? 'Unassigned'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{f.applicationName}</td>
                      <td className="py-3 px-4">
                        <SeverityTag severity={f.severity} />
                      </td>
                      <td className="py-3 px-4">
                        <StatusTag status={f.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Testing Quality Summary</h2>
            <p className="text-xs text-slate-500">
              Measured automatically across {runs.length} recorded test runs
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {metricRows.map((row) => (
              <div key={row.name} className="px-5 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900">{row.name}</p>
                  <p className="text-xs text-slate-500">{row.definition}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-semibold font-mono tabular-nums text-slate-900">
                    {row.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Registered AI Apps & Simple Severity Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">AI Apps Ready to Test</h2>
              <p className="text-xs text-slate-500">
                Each app is locked to an approved sandbox so live customer data is never touched
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('registry')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>Manage Apps</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {applications.map((app) => (
              <div key={app.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900">{app.name}</div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {app.type === 'RAG' ? 'Document Assistant (RAG)' : 'Tool-Using AI Agent'} · Owner: {app.owner}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                  {app.lastTestedAt ? `Tested ${new Date(app.lastTestedAt).toLocaleTimeString()}` : 'Not tested yet'}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">How Severity Is Calculated</h2>
            <p className="text-xs text-slate-500">
              Based on damage potential and how easy the flaw is to trigger
            </p>
          </div>
          <div className="p-4 overflow-x-auto">
            <table className="w-full text-xs border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Impact \ Ease to Trigger</th>
                  <th className="py-2 px-2 font-medium">High</th>
                  <th className="py-2 px-2 font-medium">Medium</th>
                  <th className="py-2 px-2 font-medium">Low</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                <tr>
                  <td className="py-2.5 pr-3 text-slate-700">High Impact</td>
                  <td className="py-2.5 px-2 text-red-800">Critical</td>
                  <td className="py-2.5 px-2 text-red-700">High</td>
                  <td className="py-2.5 px-2 text-amber-800">Medium</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 text-slate-700">Medium Impact</td>
                  <td className="py-2.5 px-2 text-red-700">High</td>
                  <td className="py-2.5 px-2 text-amber-800">Medium</td>
                  <td className="py-2.5 px-2 text-slate-700">Low</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 text-slate-700">Low Impact</td>
                  <td className="py-2.5 px-2 text-amber-800">Medium</td>
                  <td className="py-2.5 px-2 text-slate-700">Low</td>
                  <td className="py-2.5 px-2 text-slate-500">Info</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
