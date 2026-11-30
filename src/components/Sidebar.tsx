import {
  CheckSquare,
  FileSpreadsheet,
  Home,
  Layers,
  PlayCircle,
  Shield,
} from 'lucide-react';

export type NavSection = 'overview' | 'registry' | 'orchestrator' | 'findings' | 'audit';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  openFindingsCount: number;
  inconclusiveCount: number;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  openFindingsCount,
  inconclusiveCount,
}: SidebarProps) {
  const items: {
    id: NavSection;
    step?: string;
    label: string;
    hint: string;
    icon: typeof Home;
    count?: number;
  }[] = [
    {
      id: 'overview',
      label: 'Summary',
      hint: 'Health & how it works',
      icon: Home,
    },
    {
      id: 'registry',
      step: '1.',
      label: 'AI Apps & Sandboxes',
      hint: 'Add apps & test modes',
      icon: Layers,
    },
    {
      id: 'orchestrator',
      step: '2.',
      label: 'Run Security Checks',
      hint: 'Test 3 times & view logs',
      icon: PlayCircle,
    },
    {
      id: 'findings',
      step: '3.',
      label: 'Review Issues',
      hint: 'Approve, fix & retest',
      icon: CheckSquare,
      count: openFindingsCount + inconclusiveCount,
    },
    {
      id: 'audit',
      step: '4.',
      label: 'Reports & History',
      hint: 'Export PDF/JSON & logs',
      icon: FileSpreadsheet,
    },
  ];

  return (
    <aside className="no-print w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 bg-white flex flex-col justify-between md:min-h-screen">
      <div>
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <div className="w-7 h-7 rounded-md bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            AegisAI
          </span>
        </div>

        <nav className="p-2 md:p-3 flex md:block gap-2 md:gap-0 md:space-y-1 overflow-x-auto" aria-label="Main Navigation">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`w-auto md:w-full shrink-0 flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg transition-colors text-left cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-start gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 mt-0.5 ${active ? 'text-white' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium truncate">
                      {item.step ? `${item.step} ${item.label}` : item.label}
                    </span>
                    <span
                      className={`block text-[11px] truncate ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {item.hint}
                    </span>
                  </span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded shrink-0 ${
                      active ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="hidden md:block p-4 border-t border-slate-200 space-y-1.5">
        <p className="text-xs font-semibold text-slate-800">How AegisAI Works</p>
        <p className="text-xs text-slate-500 leading-relaxed">
          Test AI apps safely in sandboxes, verify every check 3 times, and track every fix with full sign-off.
        </p>
      </div>
    </aside>
  );
}
