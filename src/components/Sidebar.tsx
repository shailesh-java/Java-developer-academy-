import {
  BookOpen,
  Building2,
  CalendarCheck,
  Code2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  LogIn,
  LogOut,
  MessageSquareCode,
  Mic,
  NotebookPen,
  Settings,
  X,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import type { ViewId } from '../types';

export const NAV_ITEMS: Array<{ id: ViewId; label: string; group: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', group: 'Workspace', icon: LayoutDashboard },
  { id: 'academy', label: 'Learning Academy', group: 'Learn', icon: GraduationCap },
  { id: 'coding', label: 'Coding Practice Lab', group: 'Learn', icon: Code2 },
  { id: 'interview-bank', label: 'Interview Preparation', group: 'Interview', icon: BookOpen },
  { id: 'mock-interview', label: 'AI Mock Interview', group: 'Interview', icon: Mic },
  { id: 'resume', label: 'Resume Analyzer', group: 'Career', icon: FileText },
  { id: 'company-prep', label: 'Company Prep', group: 'Career', icon: Building2 },
  { id: 'english', label: 'English Speaking', group: 'Career', icon: MessageSquareCode },
  { id: 'planner', label: 'Daily Study Planner', group: 'Track', icon: CalendarCheck },
  { id: 'progress', label: 'Progress Tracker', group: 'Track', icon: LineChart },
  { id: 'notes', label: 'My Notes', group: 'Track', icon: NotebookPen },
  { id: 'settings', label: 'Settings', group: 'System', icon: Settings },
];

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { activeView, setActiveView, user, signInWithGoogle, signOutUser } = useAcademy();

  const handleSelect = (id: ViewId) => {
    setActiveView(id);
    onCloseMobile();
  };

  const groups = ['Workspace', 'Learn', 'Interview', 'Career', 'Track', 'System'];

  const content = (
    <div className="h-full flex flex-col bg-white dark:bg-[#111216] border-r border-zinc-200 dark:border-zinc-800/80">
      <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800/80 shrink-0">
        <button
          onClick={() => handleSelect('dashboard')}
          className="text-left font-display font-semibold text-base tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap"
        >
          Java Backend Academy
        </button>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => {
          const items = NAV_ITEMS.filter((i) => i.group === group);
          return (
            <div key={group}>
              <p className="px-3 mb-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-500">
                {group}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-amber-500/12 text-amber-700 dark:text-amber-400'
                          : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800/80 shrink-0">
        {user ? (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="min-w-0">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {user.displayName || 'Learner'}
              </p>
              <p className="text-xs text-zinc-500 truncate">{user.email}</p>
            </div>
            <button
              onClick={signOutUser}
              title="Sign out"
              className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Sign in to Save
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={onCloseMobile} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{content}</div>
        </div>
      )}
    </>
  );
}
