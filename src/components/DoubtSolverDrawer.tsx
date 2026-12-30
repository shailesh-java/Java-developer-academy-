import { useState } from 'react';
import { Loader2, Send, X } from 'lucide-react';
import { askDoubtApi } from '../lib/api';

const SUBJECTS = [
  'Core Java',
  'Advanced Java',
  'Spring Framework',
  'Spring Boot',
  'Microservices',
  'MongoDB',
  'SQL',
  'Coding Error',
  'Interview Prep',
];

export function DoubtSolverDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [subject, setSubject] = useState('Core Java');
  const [question, setQuestion] = useState('');
  const [code, setCode] = useState('');
  const [errorLog, setErrorLog] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<Awaited<ReturnType<typeof askDoubtApi>> | null>(null);

  if (!open) return null;

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await askDoubtApi({ question, code, errorLog, subject });
      setAnswer(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get AI mentor answer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl h-full bg-white dark:bg-[#111216] border-l border-zinc-200 dark:border-zinc-800 flex flex-col">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-display font-semibold text-base text-zinc-900 dark:text-zinc-100">
              AI Doubt Solver
            </h2>
            <p className="text-xs text-zinc-500">Ask anything about Java, Spring Boot, SQL, or errors · Step-by-step simple English</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Close doubt solver"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <form onSubmit={handleAsk} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Subject
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Your Question
              </label>
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Example: What is NullPointerException? How does @Autowired work in Spring Boot?"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Code Snippet (Optional)
              </label>
              <textarea
                rows={3}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Paste Java, Spring Boot, SQL, or MongoDB code here..."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Error Message (Optional)
              </label>
              <input
                value={errorLog}
                onChange={(e) => setErrorLog(e.target.value)}
                placeholder="e.g. Exception in thread main java.lang.NullPointerException"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {loading ? 'Mentor is thinking...' : 'Ask AI Mentor'}
            </button>
          </form>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {answer && (
            <div className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-semibold text-base text-zinc-900 dark:text-zinc-100">
                {answer.title}
              </h3>

              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#181a20] p-4 space-y-1.5">
                <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                  Simple Beginner Explanation
                </p>
                <p className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                  {answer.gujaratiExplanation}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-zinc-500">Quick Summary</p>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{answer.englishSummary}</p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-zinc-500">Real-Life Example</p>
                <p className="text-sm text-zinc-700 dark:text-zinc-300">{answer.realLifeExample}</p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-zinc-500">Step-by-Step Guide</p>
                <ol className="list-decimal list-inside space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
                  {answer.stepByStepGuide.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {answer.correctedOrSampleCode && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-zinc-500">Example / Fixed Code</p>
                  <pre className="rounded-lg bg-zinc-950 text-zinc-100 p-4 text-xs font-mono overflow-x-auto">
                    <code>{answer.correctedOrSampleCode}</code>
                  </pre>
                </div>
              )}

              {answer.commonMistake && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Common mistake: {answer.commonMistake}
                </p>
              )}

              {answer.interviewTip && (
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  Interview tip: {answer.interviewTip}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
