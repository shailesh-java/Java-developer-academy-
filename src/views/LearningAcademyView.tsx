import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  Loader2,
  NotebookPen,
  Sparkles,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { ALL_TOPICS, CURRICULUM, getTopicById } from '../data/curriculum';
import { generateTopicLessonApi } from '../lib/api';
import type { TopicLessonContent } from '../types';

export function LearningAcademyView() {
  const { selectedTopicId, openTopic, topicProgress, markTopicComplete, addNote, notify } = useAcademy();

  const resolved = getTopicById(selectedTopicId || ALL_TOPICS[0].id) ?? {
    subject: CURRICULUM[0],
    topic: CURRICULUM[0].topics[0],
    index: 0,
  };
  const { subject, topic } = resolved;

  const [expandedSubject, setExpandedSubject] = useState<string>(subject.id);
  const [aiLessons, setAiLessons] = useState<Record<string, TopicLessonContent>>({});
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    setExpandedSubject(subject.id);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setLessonError(null);
  }, [topic.id, subject.id]);

  const activeLesson: TopicLessonContent | undefined = topic.preloaded || aiLessons[topic.id];
  const isCompleted = Boolean(topicProgress[topic.id]?.completed);

  const flatIndex = ALL_TOPICS.findIndex((t) => t.id === topic.id);
  const prevTopic = flatIndex > 0 ? ALL_TOPICS[flatIndex - 1] : null;
  const nextTopic = flatIndex < ALL_TOPICS.length - 1 ? ALL_TOPICS[flatIndex + 1] : null;

  const handleGenerateLesson = async () => {
    setLoadingLesson(true);
    setLessonError(null);
    try {
      const lesson = await generateTopicLessonApi({
        subject: subject.title,
        topic: topic.title,
        level: topic.level,
      });
      setAiLessons((prev) => ({ ...prev, [topic.id]: lesson }));
    } catch (err) {
      setLessonError(err instanceof Error ? err.message : 'Could not generate lesson right now.');
    } finally {
      setLoadingLesson(false);
    }
  };

  const handleToggleComplete = async () => {
    let score: number | undefined;
    if (activeLesson?.quiz?.length && quizSubmitted) {
      const correct = activeLesson.quiz.filter((q, i) => quizAnswers[i] === q.correctIndex).length;
      score = Math.round((correct / activeLesson.quiz.length) * 100);
    }
    await markTopicComplete(topic.id, subject.id, !isCompleted, score);
  };

  const handleSaveToNotes = async () => {
    if (!activeLesson) return;
    await addNote({
      title: topic.title,
      subject: subject.title,
      content: `${activeLesson.simpleEnglishExplanation}\n\nEasy Explanation:\n${activeLesson.gujaratiExplanation}\n\nRevision Notes:\n- ${activeLesson.revisionNotes.join('\n- ')}`,
      codeSnippet: activeLesson.codeExample,
      isRevision: true,
    });
  };

  const handleCopyCode = () => {
    if (!activeLesson?.codeExample) return;
    navigator.clipboard.writeText(activeLesson.codeExample);
    notify('Code example copied.');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Subject & Topic Navigator */}
      <aside className="xl:col-span-4 2xl:col-span-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] overflow-hidden xl:sticky xl:top-20">
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
          <h2 className="font-display font-semibold text-sm text-zinc-900 dark:text-zinc-100">
            Complete Syllabus
          </h2>
          <p className="text-xs text-zinc-500 tabular-nums">
            {CURRICULUM.length} subjects · {ALL_TOPICS.length} topics
          </p>
        </div>
        <div className="max-h-[68vh] overflow-y-auto divide-y divide-zinc-200 dark:divide-zinc-800/80">
          {CURRICULUM.map((sub) => {
            const doneCount = sub.topics.filter((t) => topicProgress[t.id]?.completed).length;
            const isOpen = expandedSubject === sub.id;
            return (
              <div key={sub.id}>
                <button
                  onClick={() => setExpandedSubject(isOpen ? '' : sub.id)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {sub.title}
                    </p>
                    <p className="text-[11px] text-zinc-500 font-mono tabular-nums">
                      {doneCount}/{sub.topics.length} completed
                    </p>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 text-zinc-400 transition-transform shrink-0 ${
                      isOpen ? 'rotate-90' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="pb-2 px-2 space-y-0.5 bg-zinc-50/50 dark:bg-[#101216]">
                    {sub.topics.map((t) => {
                      const active = t.id === topic.id;
                      const done = Boolean(topicProgress[t.id]?.completed);
                      return (
                        <button
                          key={t.id}
                          onClick={() => openTopic(t.id)}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-colors ${
                            active
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 font-medium'
                              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          )}
                          <span className="truncate flex-1">{t.title}</span>
                          {t.preloaded && (
                            <span className="text-[10px] text-amber-600 dark:text-amber-400 shrink-0">
                              Ready
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Topic Reader */}
      <article className="xl:col-span-8 2xl:col-span-9 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 md:p-8 space-y-6">
        <header className="space-y-3 pb-5 border-b border-zinc-200 dark:border-zinc-800">
          <p className="text-xs text-zinc-500">
            {subject.title} · {topic.level} · {topic.estimatedMinutes} min
          </p>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">
              {topic.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {activeLesson && (
                <button
                  onClick={handleSaveToNotes}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <NotebookPen className="w-3.5 h-3.5" />
                  Save Note
                </button>
              )}
              <button
                onClick={handleToggleComplete}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isCompleted
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-amber-600 hover:bg-amber-500 text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isCompleted ? 'Completed (Undo)' : 'Mark as Completed'}
              </button>
            </div>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{topic.summary}</p>
        </header>

        {!activeLesson ? (
          <div className="py-12 text-center space-y-4">
            <p className="font-display text-lg font-medium text-zinc-900 dark:text-zinc-100">
              Generate Full 17-Part Lesson for &ldquo;{topic.title}&rdquo;
            </p>
            <p className="text-sm text-zinc-500 max-w-xl mx-auto">
              Your AI Mentor will teach this topic from zero in simple, easy-to-follow English with WHY/WHAT/HOW/WHERE, Java code example, line-by-line guide, real-life analogy, common mistakes, interview Q&amp;As, revision notes, practice task, and a quiz.
            </p>
            {lessonError && (
              <p className="text-sm text-rose-600 dark:text-rose-400 max-w-lg mx-auto">{lessonError}</p>
            )}
            <button
              onClick={handleGenerateLesson}
              disabled={loadingLesson}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              {loadingLesson ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loadingLesson ? 'Preparing lesson...' : 'Generate Complete Lesson with AI'}
            </button>
          </div>
        ) : (
          <div className="space-y-7">
            {/* Gujarati Explanation Highlight */}
            <section className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-5 space-y-2">
              <h2 className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                1. Easy Beginner Explanation
              </h2>
              <p className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                {activeLesson.gujaratiExplanation}
              </p>
            </section>

            {/* Beginner Definition + WHY / HOW / WHERE */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <h3 className="text-xs font-medium text-zinc-500">WHAT — Beginner Definition</h3>
                <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">{activeLesson.definition}</p>
              </div>
              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <h3 className="text-xs font-medium text-zinc-500">WHY — Why Is It Used?</h3>
                <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">{activeLesson.whyUsed}</p>
              </div>
              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <h3 className="text-xs font-medium text-zinc-500">HOW — How Does It Work?</h3>
                <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">{activeLesson.howItWorks}</p>
              </div>
              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <h3 className="text-xs font-medium text-zinc-500">WHERE — Used in Real Projects</h3>
                <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">{activeLesson.whereUsedInProjects}</p>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="font-display font-semibold text-base text-zinc-900 dark:text-zinc-100">
                Simple English Explanation &amp; Real-Life Example
              </h3>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {activeLesson.simpleEnglishExplanation}
              </p>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-[#181a20] rounded-lg p-3 border border-zinc-200 dark:border-zinc-800">
                Real-life example: {activeLesson.realLifeExample}
              </p>
            </section>

            {/* Syntax & Code Example */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-semibold text-base text-zinc-900 dark:text-zinc-100">
                  Syntax &amp; Practical Code Example
                </h3>
                <button
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Code
                </button>
              </div>
              <pre className="rounded-lg bg-zinc-950 text-zinc-100 p-4 text-xs font-mono overflow-x-auto">
                <code>{activeLesson.syntax}</code>
              </pre>
              <pre className="rounded-lg bg-zinc-950 text-zinc-100 p-4 text-xs font-mono overflow-x-auto">
                <code>{activeLesson.codeExample}</code>
              </pre>
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0f1115] p-3">
                <p className="text-[11px] font-medium text-zinc-500 mb-1">Expected Output</p>
                <pre className="text-xs font-mono text-emerald-700 dark:text-emerald-400 whitespace-pre-wrap">
                  {activeLesson.expectedOutput}
                </pre>
              </div>
            </section>

            {/* Line-by-Line Explanation */}
            <section className="space-y-2">
              <h3 className="font-display font-semibold text-base text-zinc-900 dark:text-zinc-100">
                Line-by-Line Explanation
              </h3>
              <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 dark:bg-[#181a20] text-zinc-500">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Code Line</th>
                      <th className="px-4 py-2.5 font-medium">Explanation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {activeLesson.lineByLineExplanation.map((row, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2.5 font-mono text-amber-700 dark:text-amber-300 align-top">
                          {row.line}
                        </td>
                        <td className="px-4 py-2.5 text-zinc-700 dark:text-zinc-300">
                          {row.explanation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Common Mistakes & Revision Notes */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-rose-500/25 bg-rose-500/5 space-y-2">
                <h3 className="text-xs font-semibold text-rose-700 dark:text-rose-400">Common Mistakes</h3>
                <ul className="list-disc list-inside space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
                  {activeLesson.commonMistakes.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl border border-emerald-500/25 bg-emerald-500/5 space-y-2">
                <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Short Revision Notes
                </h3>
                <ul className="list-disc list-inside space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
                  {activeLesson.revisionNotes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Interview Questions */}
            <section className="space-y-3">
              <h3 className="font-display font-semibold text-base text-zinc-900 dark:text-zinc-100">
                Interview Questions on This Topic
              </h3>
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-y border-zinc-200 dark:border-zinc-800">
                {activeLesson.interviewQuestions.map((iq, i) => (
                  <div key={i} className="py-4 space-y-2">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Q: {iq.question}</p>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      <span className="text-zinc-500">Simple English: </span>
                      {iq.answerEn}
                    </p>
                    <p className="text-sm text-amber-700 dark:text-amber-300/90">
                      Easy tip: {iq.explanationGu}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Practice Task */}
            <section className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#181a20] space-y-1">
              <h3 className="text-xs font-semibold text-zinc-500">Hands-On Practice Task</h3>
              <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">{activeLesson.practiceTask}</p>
            </section>

            {/* Interactive Quiz */}
            {activeLesson.quiz?.length > 0 && (
              <section className="space-y-4 pt-2">
                <h3 className="font-display font-semibold text-base text-zinc-900 dark:text-zinc-100">
                  Quick Check Quiz
                </h3>
                {activeLesson.quiz.map((q, qi) => (
                  <div
                    key={qi}
                    className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-3"
                  >
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {qi + 1}. {q.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oi) => {
                        const selected = quizAnswers[qi] === oi;
                        const isRight = quizSubmitted && oi === q.correctIndex;
                        const isWrong = quizSubmitted && selected && oi !== q.correctIndex;
                        return (
                          <button
                            key={oi}
                            disabled={quizSubmitted}
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [qi]: oi }))}
                            className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                              isRight
                                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : isWrong
                                  ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                  : selected
                                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        {q.explanationGu}
                      </p>
                    )}
                  </div>
                ))}
                <button
                  onClick={() => setQuizSubmitted(true)}
                  disabled={quizSubmitted}
                  className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium disabled:opacity-50"
                >
                  {quizSubmitted ? 'Quiz Checked' : 'Check Quiz Answers'}
                </button>
              </section>
            )}
          </div>
        )}

        {/* Previous / Next Navigation */}
        <footer className="pt-6 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          {prevTopic ? (
            <button
              onClick={() => openTopic(prevTopic.id)}
              className="inline-flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="truncate max-w-[180px]">{prevTopic.title}</span>
            </button>
          ) : (
            <span />
          )}
          {nextTopic && (
            <button
              onClick={() => openTopic(nextTopic.id)}
              className="inline-flex items-center gap-2 text-sm font-medium text-amber-600 dark:text-amber-400 hover:underline"
            >
              <span className="truncate max-w-[180px]">{nextTopic.title}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </footer>
      </article>
    </div>
  );
}
