import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAcademy } from '../context/AcademyContext';
import { ALL_TOPICS, CURRICULUM } from '../data/curriculum';
import { recommendStudyApi } from '../lib/api';

export function ProgressTrackerView() {
  const { topicProgress, codingSubmissions, interviewProgress, mockInterviews, profile } = useAcademy();
  const [loadingAi, setLoadingAi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<Awaited<ReturnType<typeof recommendStudyApi>> | null>(null);

  const completedTopics = Object.values(topicProgress).filter((t) => t.completed).length;
  const codingSolved = new Set(codingSubmissions.filter((s) => s.status === 'solved').map((s) => s.questionId)).size;
  const interviewLearned = Object.values(interviewProgress).filter((i) => i.learned).length;
  const avgMockScore = mockInterviews.length
    ? Number((mockInterviews.reduce((a, b) => a + b.overallScore, 0) / mockInterviews.length).toFixed(1))
    : 0;

  const subjectChartData = CURRICULUM.map((s) => {
    const done = s.topics.filter((t) => topicProgress[t.id]?.completed).length;
    return {
      subject: s.shortTitle,
      completed: done,
      pending: s.topics.length - done,
    };
  });

  const mockTrendData = [...mockInterviews]
    .reverse()
    .map((m, idx) => ({
      session: `#${idx + 1}`,
      overall: m.overallScore,
      technical: m.technicalScore,
      communication: m.communicationScore,
    }));

  const weakTopics = Array.from(
    new Set(mockInterviews.flatMap((m) => m.weakTopics || []))
  ).slice(0, 10);

  const handleRecommend = async () => {
    setLoadingAi(true);
    setError(null);
    try {
      const pendingSubjects = CURRICULUM.filter(
        (s) => s.topics.some((t) => !topicProgress[t.id]?.completed)
      ).map((s) => s.title);
      const res = await recommendStudyApi({
        completedTopics,
        totalTopics: ALL_TOPICS.length,
        codingSolved,
        interviewLearned,
        mockCount: mockInterviews.length,
        avgMockScore,
        weakTopics,
        pendingSubjects,
      });
      setRecommendation(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate recommendation.');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
            Personal Progress Tracker
          </h1>
          <p className="text-xs text-zinc-500">
            Live analytics calculated strictly from your real saved study records
          </p>
        </div>
        <button
          onClick={handleRecommend}
          disabled={loadingAi}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium disabled:opacity-50"
        >
          {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loadingAi ? 'Analyzing progress...' : 'AI Study Recommendation'}
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          ['Topics Done', `${completedTopics} / ${ALL_TOPICS.length}`],
          ['Pending Topics', `${ALL_TOPICS.length - completedTopics}`],
          ['Coding Solved', `${codingSolved}`],
          ['Interview Learned', `${interviewLearned}`],
          ['Study Hours', `${(profile.totalStudyMinutes / 60).toFixed(1)} h`],
        ].map(([label, val]) => (
          <div key={label} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-4">
            <p className="text-xs text-zinc-500">{label}</p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">{val}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5 space-y-4">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Curriculum Progress by Subject
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.2)" />
                <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#71717a' }} />
                <YAxis tick={{ fontSize: 11, fill: '#71717a' }} />
                <Tooltip contentStyle={{ backgroundColor: '#181a20', borderColor: '#27272a', fontSize: 12 }} />
                <Bar dataKey="completed" stackId="a" fill="#f59e0b" name="Completed" />
                <Bar dataKey="pending" stackId="a" fill="#3f3f46" name="Pending" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5 space-y-4">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Mock Interview Score Trend (out of 10)
          </h2>
          {mockTrendData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-zinc-500">
              Complete a mock interview to see your real score trend chart.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mockTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.2)" />
                  <XAxis dataKey="session" tick={{ fontSize: 11, fill: '#71717a' }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: '#71717a' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#181a20', borderColor: '#27272a', fontSize: 12 }} />
                  <Line type="monotone" dataKey="overall" stroke="#f59e0b" strokeWidth={2} name="Overall" />
                  <Line type="monotone" dataKey="technical" stroke="#10b981" strokeWidth={2} name="Technical" />
                  <Line type="monotone" dataKey="communication" stroke="#38bdf8" strokeWidth={2} name="Communication" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {weakTopics.length > 0 && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5 space-y-2">
          <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Weak Topics Flagged From Mock Interviews
          </h3>
          <p className="text-xs text-rose-600 dark:text-rose-400">{weakTopics.join(' · ')}</p>
        </div>
      )}

      {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      {recommendation && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {recommendation.headlineEn}
          </h3>
          <p className="text-sm text-zinc-800 dark:text-zinc-200">{recommendation.adviceGu}</p>
          <ul className="list-disc list-inside text-sm text-zinc-700 dark:text-zinc-300 space-y-1">
            {recommendation.nextSteps.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a]">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 dark:bg-[#181a20] text-zinc-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Day</th>
                  <th className="px-4 py-2 font-medium">Recommended Focus</th>
                  <th className="px-4 py-2 font-medium">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {recommendation.weeklyFocusPlan.map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2 font-medium">{row.day}</td>
                    <td className="px-4 py-2">{row.focus}</td>
                    <td className="px-4 py-2 font-mono tabular-nums text-zinc-500">{row.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
