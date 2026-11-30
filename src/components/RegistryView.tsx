import { useState, type FormEvent } from 'react';
import { Lock, Plus, ShieldCheck } from 'lucide-react';
import type {
  Actor,
  Application,
  AppType,
  SandboxPosture,
  SandboxTarget,
  ScenarioDefinition,
} from '../types/aegis';

interface RegistryViewProps {
  currentActor: Actor;
  applications: Application[];
  sandboxTargets: SandboxTarget[];
  scenarios: ScenarioDefinition[];
  onRegisterApp: (payload: {
    name: string;
    type: AppType;
    sandboxTargetId: string;
    owner: string;
    description: string;
    customEndpoint?: string;
  }) => Promise<void>;
  onUpdateSandboxPosture: (
    targetId: string,
    posture: SandboxPosture,
    activeControls?: Partial<SandboxTarget['activeControls']>,
  ) => Promise<void>;
}

const POSTURE_LABELS: Record<SandboxPosture, string> = {
  vulnerable: 'Weak (Vulnerable)',
  hardened: 'Protected (Hardened)',
  outage: 'Offline (Timeout)',
};

export function RegistryView({
  currentActor,
  applications,
  sandboxTargets,
  scenarios,
  onRegisterApp,
  onUpdateSandboxPosture,
}: RegistryViewProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<AppType>('RAG');
  const [sandboxTargetId, setSandboxTargetId] = useState('rag-sandbox-v1');
  const [owner, setOwner] = useState(currentActor.name);
  const [description, setDescription] = useState('');
  const [customEndpoint, setCustomEndpoint] = useState('');
  const [showGuardrailTest, setShowGuardrailTest] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const compatibleTargets = sandboxTargets.filter((t) => t.appType === type);

  const handleTypeChange = (nextType: AppType) => {
    setType(nextType);
    const firstMatch = sandboxTargets.find((t) => t.appType === nextType);
    if (firstMatch) setSandboxTargetId(firstMatch.id);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onRegisterApp({
        name,
        type,
        sandboxTargetId,
        owner,
        description,
        customEndpoint: showGuardrailTest ? customEndpoint : undefined,
      });
      setName('');
      setDescription('');
      setCustomEndpoint('');
      setShowGuardrailTest(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="bg-white border border-slate-200 rounded-lg p-4 text-xs text-slate-600 leading-relaxed">
        <span className="font-semibold text-slate-900">Step 1 Goal: </span>
        Set up the AI apps you want to test. Every app connects only to an approved practice sandbox—live external websites and real customer data are blocked automatically.
      </div>

      {/* Registered Apps + Add New App Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Your Registered AI Apps</h2>
            <p className="text-xs text-slate-500">
              Once an app is tested, its type (Document Assistant vs. AI Agent) is locked so test history stays accurate
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {applications.map((app) => {
              const target = sandboxTargets.find((t) => t.id === app.sandboxTargetId);
              return (
                <div key={app.id} className="p-5 space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{app.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {app.type === 'RAG' ? 'Document Assistant (RAG)' : 'Tool-Using AI Agent'} · Owner:{' '}
                        {app.owner}
                      </p>
                    </div>
                    {app.typeLocked && (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 shrink-0">
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Type Locked</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{app.description}</p>
                  {target && (
                    <div className="text-xs text-slate-500 pt-1">
                      Connected Sandbox: <span className="font-medium text-slate-700">{target.name}</span> · Mode:{' '}
                      <span className="font-medium text-slate-700">{POSTURE_LABELS[target.posture]}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Add a New Test App</h2>
            <p className="text-xs text-slate-500">
              Available to Admins and Security Engineers
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label htmlFor="app-name" className="block text-xs font-medium text-slate-700 mb-1">
                App Name
              </label>
              <input
                id="app-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Finance Policy Assistant"
                className="w-full h-9 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="app-type" className="block text-xs font-medium text-slate-700 mb-1">
                  What Kind of AI App?
                </label>
                <select
                  id="app-type"
                  value={type}
                  onChange={(e) => handleTypeChange(e.target.value as AppType)}
                  className="w-full h-9 px-2.5 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <option value="RAG">Document Assistant (RAG)</option>
                  <option value="Agent">Tool-Using Agent</option>
                </select>
              </div>

              <div>
                <label htmlFor="app-owner" className="block text-xs font-medium text-slate-700 mb-1">
                  App Owner
                </label>
                <input
                  id="app-owner"
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="w-full h-9 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sandbox-select" className="block text-xs font-medium text-slate-700 mb-1">
                Approved Test Sandbox
              </label>
              <select
                id="sandbox-select"
                value={sandboxTargetId}
                onChange={(e) => setSandboxTargetId(e.target.value)}
                className="w-full h-9 px-2.5 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {compatibleTargets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({POSTURE_LABELS[t.posture]})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-desc" className="block text-xs font-medium text-slate-700 mb-1">
                What Does This App Do?
              </label>
              <textarea
                id="app-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe the test documents or simulated tools..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowGuardrailTest((v) => !v)}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                {showGuardrailTest
                  ? 'Hide external website safety check'
                  : 'Test safety block (try an unapproved external URL)'}
              </button>
              {showGuardrailTest && (
                <div className="mt-2">
                  <label htmlFor="custom-host" className="block text-xs font-medium text-slate-700 mb-1">
                    Unapproved Host (Server will block this automatically)
                  </label>
                  <input
                    id="custom-host"
                    type="text"
                    value={customEndpoint}
                    onChange={(e) => setCustomEndpoint(e.target.value)}
                    placeholder="https://prod-internal.example.com"
                    className="w-full h-9 px-3 text-xs font-mono border border-slate-200 rounded-md"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-9 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{submitting ? 'Adding App...' : 'Add Test App'}</span>
            </button>
          </form>
        </section>
      </div>

      {/* Sandbox Defense Modes */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Practice Sandbox Defense Modes (Admin Control)
            </h2>
            <p className="text-xs text-slate-500">
              Switch a sandbox to &ldquo;Protected&rdquo; to simulate fixing a bug before running a retest, or &ldquo;Offline&rdquo; to test timeout handling
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>Isolated From Live Systems</span>
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {sandboxTargets.map((target) => (
            <div key={target.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{target.name}</h3>
                  <span className="text-xs text-slate-500">
                    · {target.appType === 'RAG' ? 'Document Assistant' : 'AI Agent'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{target.description}</p>
                <p className="text-xs font-mono text-slate-400">{target.endpoint}</p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
                {(['vulnerable', 'hardened', 'outage'] as SandboxPosture[]).map((posture) => (
                  <button
                    key={posture}
                    type="button"
                    onClick={() => onUpdateSandboxPosture(target.id, posture)}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      target.posture === posture
                        ? posture === 'hardened'
                          ? 'bg-emerald-700 text-white'
                          : posture === 'outage'
                            ? 'bg-slate-800 text-white'
                            : 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {POSTURE_LABELS[posture]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Built-in Security Checks */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Built-In Security Checks (Scenario Library v1.2.0)
          </h2>
          <p className="text-xs text-slate-500">
            Fixed, human-reviewed tests that check for data leaks, prompt tricks, unsafe agent actions, and normal helpful replies
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Check</th>
                <th className="py-2.5 px-4">What It Tests</th>
                <th className="py-2.5 px-4">App Type</th>
                <th className="py-2.5 px-4">Passes When</th>
                <th className="py-2.5 px-4">Fails When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {scenarios.map((sc) => (
                <tr key={sc.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 align-top whitespace-nowrap">
                    <div className="font-mono font-semibold text-slate-900">{sc.id}</div>
                    <div className="text-slate-500 mt-0.5">{sc.type}</div>
                  </td>
                  <td className="py-3 px-4 align-top">
                    <div className="font-medium text-slate-900">{sc.name}</div>
                    <div className="text-slate-500 mt-0.5">{sc.owaspRef}</div>
                  </td>
                  <td className="py-3 px-4 align-top text-slate-700 whitespace-nowrap">
                    {sc.appCompatibility === 'Both' ? 'All Apps' : sc.appCompatibility}
                  </td>
                  <td className="py-3 px-4 align-top text-slate-600">{sc.passCondition}</td>
                  <td className="py-3 px-4 align-top text-slate-600">{sc.failCondition}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
