import { useState } from 'react';
import { CheckSquare, Plus, Square, Timer, Trash2 } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';

const CATEGORIES = [
  'Core Java',
  'Coding Practice',
  'Spring Boot',
  'Microservices',
  'MongoDB',
  'SQL',
  'Interview Questions',
  'Mock Interview',
  'English Practice',
  'Project Development',
  'Revision',
];

export function StudyPlannerView() {
  const { plannerTasks, addTask, editTask, removeTask, profile, logStudyMinutes } = useAcademy();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [goalType, setGoalType] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [filterGoal, setFilterGoal] = useState<'all' | 'daily' | 'weekly' | 'monthly'>('all');
  const [logMinutes, setLogMinutes] = useState(30);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addTask({
      title: title.trim(),
      category,
      goalType,
      dueDate,
      durationMinutes,
      completed: false,
    });
    setTitle('');
  };

  const visibleTasks =
    filterGoal === 'all' ? plannerTasks : plannerTasks.filter((t) => t.goalType === filterGoal);
  const dailyTasks = plannerTasks.filter((t) => t.goalType === 'daily');
  const dailyDone = dailyTasks.filter((t) => t.completed).length;
  const dailyPct = dailyTasks.length ? Math.round((dailyDone / dailyTasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
            Daily Study Planner
          </h1>
          <p className="text-xs text-zinc-500 tabular-nums">
            Streak: {profile.streakCount} day(s) · Total logged: {profile.totalStudyMinutes} min · Daily Target: {profile.dailyTargetMinutes} min
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={5}
            max={300}
            value={logMinutes}
            onChange={(e) => setLogMinutes(Number(e.target.value) || 30)}
            className="w-20 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#14161a] px-2.5 py-1.5 text-xs font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
          />
          <button
            onClick={() => logStudyMinutes(logMinutes)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium whitespace-nowrap"
          >
            <Timer className="w-3.5 h-3.5" />
            Log Study Time
          </button>
        </div>
      </div>

      {/* Daily Progress Bar */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">Daily Goal Progress</span>
          <span className="font-mono text-zinc-500 tabular-nums">
            {dailyDone}/{dailyTasks.length} tasks ({dailyPct}%)
          </span>
        </div>
        <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
          <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${dailyPct}%` }} />
        </div>
      </div>

      {/* Add Task Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5 grid grid-cols-1 md:grid-cols-12 gap-3"
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add study task (e.g. Revise HashMap internal working & solve 2 Java questions)"
          className="md:col-span-4 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="md:col-span-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-2.5 py-2 text-xs text-zinc-900 dark:text-zinc-100"
        >
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select
          value={goalType}
          onChange={(e) => setGoalType(e.target.value as 'daily' | 'weekly' | 'monthly')}
          className="md:col-span-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-2.5 py-2 text-xs text-zinc-900 dark:text-zinc-100"
        >
          <option value="daily">Daily Goal</option>
          <option value="weekly">Weekly Goal</option>
          <option value="monthly">Monthly Goal</option>
        </select>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="md:col-span-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-2.5 py-2 text-xs text-zinc-900 dark:text-zinc-100"
        />
        <input
          type="number"
          min={5}
          max={480}
          value={durationMinutes}
          onChange={(e) => setDurationMinutes(Number(e.target.value) || 30)}
          className="md:col-span-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-2 py-2 text-xs font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
          title="Minutes"
        />
        <button
          type="submit"
          className="md:col-span-1 inline-flex items-center justify-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium py-2"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </form>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 w-fit">
        {(['all', 'daily', 'weekly', 'monthly'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilterGoal(f)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
              filterGoal === f
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] divide-y divide-zinc-200 dark:divide-zinc-800">
        {visibleTasks.length === 0 ? (
          <p className="p-8 text-center text-sm text-zinc-500">
            No tasks here yet. Add your first study goal above.
          </p>
        ) : (
          visibleTasks.map((t) => (
            <div key={t.id} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <button
                  onClick={() => editTask(t.id, { completed: !t.completed })}
                  className="mt-0.5 text-amber-600 dark:text-amber-400 shrink-0"
                >
                  {t.completed ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-zinc-400" />}
                </button>
                <div className="min-w-0">
                  <p className={`text-sm font-medium ${t.completed ? 'line-through text-zinc-500' : 'text-zinc-900 dark:text-zinc-100'}`}>
                    {t.title}
                  </p>
                  <p className="text-xs text-zinc-500 tabular-nums">
                    {t.category} · {t.goalType} · Due {t.dueDate} · {t.durationMinutes} min
                  </p>
                </div>
              </div>
              <button
                onClick={() => removeTask(t.id)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 shrink-0"
                title="Delete task"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
