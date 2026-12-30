import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Code2,
  FileText,
  GraduationCap,
  LogIn,
  MessageSquareCode,
  Mic,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { ALL_TOPICS, CURRICULUM } from '../data/curriculum';

export function DashboardView() {
  const {
    profile,
    user,
    signInWithGoogle,
    topicProgress,
    interviewProgress,
    codingSubmissions,
    mockInterviews,
    plannerTasks,
    openTopic,
    setActiveView,
    setDoubtOpen,
  } = useAcademy();

  const completedTopics = Object.values(topicProgress).filter((t) => t.completed).length;
  const totalTopics = ALL_TOPICS.length;
  const overallPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
  const solvedCount = new Set(
    codingSubmissions.filter((c) => c.status === 'solved').map((c) => c.questionId)
  ).size;
  const learnedInterviews = Object.values(interviewProgress).filter((i) => i.learned).length;
  const avgMock =
    mockInterviews.length > 0
      ? (mockInterviews.reduce((acc, m) => acc + m.overallScore, 0) / mockInterviews.length).toFixed(1)
      : '—';

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayTasks = plannerTasks.filter((t) => t.goalType === 'daily' || t.dueDate === todayStr).slice(0, 4);

  // Next uncompleted topic suggestion
  const nextTopic = ALL_TOPICS.find((t) => !topicProgress[t.id]?.completed) || ALL_TOPICS[0];

  return (
    <div className="space-y-8">
      {/* Hero Workspace Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-900 min-h-[220px] flex items-end">
        <img
          src="/src/assets/images/academy_banner_1798609583431.jpg"
          alt="Focused Java backend developer workspace"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0d0f] via-[#0c0d0f]/70 to-transparent" />
        <div className="relative z-10 w-full p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-amber-400">
              {profile.education || 'BCA Graduate (Fresher)'} · Target: {profile.targetRole || 'Java Backend Developer'}
            </p>
            <h1 className="font-display text-2xl md:text-3xl font-semibold text-white tracking-tight text-balance">
              Welcome back, {profile.displayName}
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Learn every Java Backend concept in simple English, practice 500+ coding problems, and prepare for MNC interviews with voice feedback.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => openTopic(nextTopic.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              Continue Learning
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDoubtOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-zinc-600 bg-zinc-900/70 hover:bg-zinc-800 text-zinc-100 text-sm font-medium transition-colors whitespace-nowrap"
            >
              Ask AI Mentor
            </button>
          </div>
        </div>
      </section>

      {!user && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Sign in with Google to save your progress permanently
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              All Academy lessons, coding labs, and AI mentors work now, and Google Sign-in syncs your history to Firestore across sessions.
            </p>
          </div>
          <button
            onClick={signInWithGoogle}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium transition-colors shrink-0"
          >
            <LogIn className="w-4 h-4" />
            Sign in with Google
          </button>
        </div>
      )}

      {/* Real KPI Row (no fake completed data) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5">
          <p className="text-xs text-zinc-500">Topics Completed</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {completedTopics}
            <span className="text-sm font-normal text-zinc-500"> / {totalTopics}</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500 tabular-nums">{overallPct}% curriculum done</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5">
          <p className="text-xs text-zinc-500">Coding Problems Solved</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {solvedCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500 tabular-nums">{codingSubmissions.length} total saved attempts</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5">
          <p className="text-xs text-zinc-500">Interview Qs Learned</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {learnedInterviews}
          </p>
          <p className="mt-1 text-xs text-zinc-500 tabular-nums">
            {Object.values(interviewProgress).filter((i) => i.bookmarked).length} bookmarked
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5">
          <p className="text-xs text-zinc-500">Mock Interview Average</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {avgMock}
            {avgMock !== '—' && <span className="text-sm font-normal text-zinc-500"> / 10</span>}
          </p>
          <p className="mt-1 text-xs text-zinc-500 tabular-nums">
            {mockInterviews.length} completed · {profile.streakCount} day streak
          </p>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Curriculum Roadmap */}
        <div className="lg:col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Java Backend Roadmap
              </h2>
              <p className="text-xs text-zinc-500">
                Complete topics in order from Zero to MNC-ready Backend Engineer
              </p>
            </div>
            <button
              onClick={() => setActiveView('academy')}
              className="text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap"
            >
              Open Academy
            </button>
          </div>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
            {CURRICULUM.map((subject, idx) => {
              const done = subject.topics.filter((t) => topicProgress[t.id]?.completed).length;
              const pct = Math.round((done / subject.topics.length) * 100);
              const firstPending = subject.topics.find((t) => !topicProgress[t.id]?.completed) || subject.topics[0];
              return (
                <div
                  key={subject.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs text-zinc-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <button
                        onClick={() => openTopic(firstPending.id)}
                        className="font-medium text-sm text-zinc-900 dark:text-zinc-100 hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left"
                      >
                        {subject.title}
                      </button>
                    </div>
                    <p className="pl-7 text-xs text-zinc-500 truncate mt-0.5">{subject.description}</p>
                  </div>
                  <div className="flex items-center gap-4 pl-7 sm:pl-0 shrink-0">
                    <div className="w-28 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs text-zinc-500 tabular-nums w-14 text-right">
                      {done}/{subject.topics.length}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Rail: Personal AI Mentor + Today's Tasks */}
        <div className="space-y-6 flex flex-col">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden border border-zinc-300 dark:border-zinc-700 bg-zinc-800 shrink-0">
                <img
                  src="/src/assets/images/mentor_avatar_1798609579909.jpg"
                  alt="Personal AI Java Mentor"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="font-display font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                  Your Personal AI Mentor
                </h3>
                <p className="text-xs text-zinc-500">Clear, beginner-friendly English explanations</p>
              </div>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Recommended next lesson: <strong className="text-zinc-900 dark:text-zinc-100">{nextTopic.title}</strong> ({nextTopic.estimatedMinutes} min · {nextTopic.level}).
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => openTopic(nextTopic.id)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:border-amber-500/60 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors"
              >
                <GraduationCap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                Next Lesson
              </button>
              <button
                onClick={() => setActiveView('coding')}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:border-amber-500/60 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors"
              >
                <Code2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                Coding Lab
              </button>
              <button
                onClick={() => setActiveView('mock-interview')}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:border-amber-500/60 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors"
              >
                <Mic className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                Mock Interview
              </button>
              <button
                onClick={() => setActiveView('english')}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:border-amber-500/60 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors"
              >
                <MessageSquareCode className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                English Tutor
              </button>
              <button
                onClick={() => setActiveView('interview-bank')}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:border-amber-500/60 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                Q&A Bank
              </button>
              <button
                onClick={() => setActiveView('resume')}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:border-amber-500/60 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                Resume Scan
              </button>
            </div>
          </div>

          <div className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                Today&apos;s Study Plan
              </h3>
              <button
                onClick={() => setActiveView('planner')}
                className="text-xs text-amber-600 dark:text-amber-400 hover:underline"
              >
                Manage
              </button>
            </div>
            {todayTasks.length === 0 ? (
              <div className="py-4 space-y-2">
                <p className="text-xs text-zinc-500">
                  No tasks scheduled yet. Add daily Java, coding, or English goals to build consistency.
                </p>
                <button
                  onClick={() => setActiveView('planner')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
                >
                  <CalendarCheck className="w-3.5 h-3.5" />
                  Create your first task
                </button>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {todayTasks.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-2 text-xs">
                    <span className={t.completed ? 'line-through text-zinc-500' : 'text-zinc-800 dark:text-zinc-200'}>
                      {t.title}
                    </span>
                    <span className="font-mono text-zinc-500 shrink-0 tabular-nums">{t.durationMinutes}m</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
