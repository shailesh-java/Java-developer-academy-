import { useState } from 'react';
import { HelpCircle, Menu, Moon, Search, Sun } from 'lucide-react';
import { DoubtSolverDrawer } from './components/DoubtSolverDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SearchModal } from './components/SearchModal';
import { NAV_ITEMS, Sidebar } from './components/Sidebar';
import { AcademyProvider, useAcademy } from './context/AcademyContext';
import { CodingLabView } from './views/CodingLabView';
import { CompanyPrepView } from './views/CompanyPrepView';
import { DashboardView } from './views/DashboardView';
import { EnglishPracticeView } from './views/EnglishPracticeView';
import { InterviewBankView } from './views/InterviewBankView';
import { LearningAcademyView } from './views/LearningAcademyView';
import { MockInterviewView } from './views/MockInterviewView';
import { NotesView } from './views/NotesView';
import { ProgressTrackerView } from './views/ProgressTrackerView';
import { ResumeAnalyzerView } from './views/ResumeAnalyzerView';
import { SettingsView } from './views/SettingsView';
import { StudyPlannerView } from './views/StudyPlannerView';

function AcademyShell() {
  const {
    activeView,
    theme,
    toggleTheme,
    doubtOpen,
    setDoubtOpen,
    searchOpen,
    setSearchOpen,
    toast,
    syncError,
  } = useAcademy();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeView) || NAV_ITEMS[0];

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView />;
      case 'academy':
        return <LearningAcademyView />;
      case 'coding':
        return <CodingLabView />;
      case 'interview-bank':
        return <InterviewBankView />;
      case 'mock-interview':
        return <MockInterviewView />;
      case 'resume':
        return <ResumeAnalyzerView />;
      case 'company-prep':
        return <CompanyPrepView />;
      case 'english':
        return <EnglishPracticeView />;
      case 'planner':
        return <StudyPlannerView />;
      case 'progress':
        return <ProgressTrackerView />;
      case 'notes':
        return <NotesView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-[#0c0d0f] text-zinc-900 dark:text-zinc-100">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Workspace Top Bar with Breadcrumbs */}
        <header className="h-16 sticky top-0 z-30 bg-white/90 dark:bg-[#0c0d0f]/90 backdrop-blur border-b border-zinc-200 dark:border-zinc-800/80 px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-zinc-500 hidden sm:inline">Academy</span>
              <span className="text-zinc-400 hidden sm:inline">/</span>
              <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#14161a] text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
            </button>
            <button
              onClick={() => setDoubtOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              AI Doubt Solver
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="Toggle theme"
              title="Toggle light/dark theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {syncError && (
          <div className="mx-4 md:mx-8 mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            Database sync error: {syncError}
          </div>
        )}

        <main className="flex-1 p-4 md:p-8 max-w-[1440px] w-full mx-auto">{renderView()}</main>
      </div>

      <DoubtSolverDrawer open={doubtOpen} onClose={() => setDoubtOpen(false)} />
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-100 px-4 py-2.5 text-xs shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AcademyProvider>
        <AcademyShell />
      </AcademyProvider>
    </ErrorBoundary>
  );
}
