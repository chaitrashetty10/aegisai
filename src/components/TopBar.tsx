import { Play, UserCheck } from 'lucide-react';
import type { Actor, Role } from '../types/aegis';
import type { NavSection } from './Sidebar';

interface TopBarProps {
  activeSection: NavSection;
  actors: Actor[];
  currentActor: Actor;
  onChangeActor: (actorId: string) => void;
  onQuickRun: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Summary & How It Works',
  registry: '1. AI Apps & Safe Sandboxes',
  orchestrator: '2. Run Security Checks',
  findings: '3. Review & Fix Issues',
  audit: '4. Reports & Activity History',
};

const ROLE_LABELS: Record<Role, string> = {
  Admin: 'Admin (Full Access)',
  SecurityEngineer: 'Engineer (Run Tests & Fix)',
  Reviewer: 'Reviewer (Approve & Reject)',
  Viewer: 'Viewer (Read Reports & Logs)',
};

export function TopBar({
  activeSection,
  actors,
  currentActor,
  onChangeActor,
  onQuickRun,
}: TopBarProps) {
  const canRunTests = currentActor.role === 'Admin' || currentActor.role === 'SecurityEngineer';

  return (
    <header className="no-print w-full min-w-0 px-4 md:px-6 py-3 md:py-0 md:h-16 bg-white border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-8 shrink-0">
      <div className="flex items-center gap-2 text-sm min-w-0">
        <span className="text-slate-400 whitespace-nowrap">AegisAI</span>
        <span className="text-slate-300" aria-hidden="true">
          /
        </span>
        <h1 className="font-semibold text-slate-900 truncate">
          {SECTION_TITLES[activeSection]}
        </h1>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 md:gap-4 w-full md:w-auto min-w-0">
        <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
          <UserCheck className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          <label htmlFor="actor-switcher" className="sr-only">
            Signed in as
          </label>
          <select
            id="actor-switcher"
            value={currentActor.id}
            onChange={(e) => onChangeActor(e.target.value)}
            className="h-9 w-full sm:w-72 min-w-0 px-3 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
          >
            {actors.map((actor) => (
              <option key={actor.id} value={actor.id}>
                {actor.name} — {ROLE_LABELS[actor.role]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onQuickRun}
          className={`h-9 w-full sm:w-auto px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            canRunTests
              ? 'bg-blue-700 text-white hover:bg-blue-800'
              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
          }`}
          title={
            canRunTests
              ? 'Go to Step 2 to run security checks'
              : `Your current role (${currentActor.role}) is view/review only`
          }
        >
          <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Run Security Check</span>
        </button>
      </div>
    </header>
  );
}
