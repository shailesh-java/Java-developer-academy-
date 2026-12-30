import { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  MicOff,
  Search,
  Shuffle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { INTERVIEW_CATEGORIES, INTERVIEW_QUESTIONS } from '../data/interviewBank';
import { evaluateInterviewAnswerApi, type SingleAnswerEvalResponse } from '../lib/api';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const FILLER_WORDS = new Set(['um', 'uh', 'umm', 'like', 'basically', 'actually', 'literally', 'you know']);

function countSpeechMetrics(text: string, durationSeconds: number) {
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  let fillerCount = 0;
  const lower = text.toLowerCase();
  for (const w of words) {
    const clean = w.toLowerCase().replace(/[^a-z]/g, '');
    if (FILLER_WORDS.has(clean)) fillerCount++;
  }
  const youKnowMatches = lower.match(/\byou know\b/g);
  if (youKnowMatches) fillerCount += youKnowMatches.length;
  return { wordCount: words.length, fillerCount, durationSeconds };
}

export function InterviewBankView() {
  const { interviewProgress, toggleInterviewFlag, notify } = useAcademy();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [difficulty, setDifficulty] = useState<string>('All');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [revisionMode, setRevisionMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [randomId, setRandomId] = useState<string | null>(null);

  // Voice Answer Practice state
  const [practiceId, setPracticeId] = useState<string | null>(null);
  const [answersById, setAnswersById] = useState<Record<string, string>>({});
  const [evalsById, setEvalsById] = useState<Record<string, SingleAnswerEvalResponse>>({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [evalErrorById, setEvalErrorById] = useState<Record<string, string>>({});
  const [listeningId, setListeningId] = useState<string | null>(null);
  const [durationById, setDurationById] = useState<Record<string, number>>({});
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechStartRef = useRef<number>(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INTERVIEW_QUESTIONS.filter((item) => {
      if (randomId && item.id !== randomId) return false;
      if (category !== 'All' && item.category !== category) return false;
      if (difficulty !== 'All' && item.difficulty !== difficulty) return false;
      if (onlyBookmarked && !interviewProgress[item.id]?.bookmarked) return false;
      if (q) {
        return (
          item.question.toLowerCase().includes(q) ||
          item.answerEn.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.keywords.some((k) => k.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [query, category, difficulty, onlyBookmarked, interviewProgress, randomId]);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      recognitionRef.current = null;
    }
    if (listeningId && speechStartRef.current > 0) {
      const elapsed = Math.max(1, Math.round((Date.now() - speechStartRef.current) / 1000));
      setDurationById((prev) => ({ ...prev, [listeningId]: (prev[listeningId] || 0) + elapsed }));
      speechStartRef.current = 0;
    }
    setListeningId(null);
  };

  const toggleSpeaking = (questionId: string) => {
    if (listeningId === questionId) {
      stopListening();
      return;
    }
    stopListening();

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      notify('Voice recognition is not supported in this browser. You can type your answer below.');
      return;
    }

    const baseText = answersById[questionId]?.trim() || '';
    let finalChunk = '';

    const rec = new Recognition();
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalChunk += `${transcript} `;
        } else {
          interim += transcript;
        }
      }
      const combined = [baseText, finalChunk.trim(), interim.trim()].filter(Boolean).join(' ');
      setAnswersById((prev) => ({ ...prev, [questionId]: combined }));
    };

    rec.onerror = (event) => {
      if (event.error && event.error !== 'no-speech' && event.error !== 'aborted') {
        notify(`Microphone error: ${event.error}. You can type your answer instead.`);
      }
      stopListening();
    };

    rec.onend = () => {
      if (speechStartRef.current > 0) {
        const elapsed = Math.max(1, Math.round((Date.now() - speechStartRef.current) / 1000));
        setDurationById((prev) => ({ ...prev, [questionId]: (prev[questionId] || 0) + elapsed }));
        speechStartRef.current = 0;
      }
      setListeningId(null);
      recognitionRef.current = null;
    };

    recognitionRef.current = rec;
    speechStartRef.current = Date.now();
    setListeningId(questionId);
    rec.start();
  };

  const speakQuestionAloud = (text: string) => {
    if (!('speechSynthesis' in window)) {
      notify('Text-to-speech is not available in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-IN';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  const handleEvaluateAnswer = async (item: (typeof INTERVIEW_QUESTIONS)[number]) => {
    const userAnswer = (answersById[item.id] || '').trim();
    if (!userAnswer) {
      setEvalErrorById((prev) => ({
        ...prev,
        [item.id]: 'Please speak or type your answer first before evaluating.',
      }));
      return;
    }
    if (listeningId === item.id) stopListening();

    setEvaluatingId(item.id);
    setEvalErrorById((prev) => ({ ...prev, [item.id]: '' }));
    try {
      const metrics = countSpeechMetrics(userAnswer, durationById[item.id] || 0);
      const res = await evaluateInterviewAnswerApi({
        question: item.question,
        expectedAnswer: item.answerEn,
        userAnswer,
        category: item.category,
        speechMetrics: metrics,
      });
      setEvalsById((prev) => ({ ...prev, [item.id]: res }));
      // Auto-reveal the reference answer after evaluation so learner can compare
      setRevealedIds((prev) => ({ ...prev, [item.id]: true }));
    } catch (err) {
      setEvalErrorById((prev) => ({
        ...prev,
        [item.id]: err instanceof Error ? err.message : 'Failed to evaluate answer. Please try again.',
      }));
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleRandom = () => {
    if (randomId) {
      setRandomId(null);
      return;
    }
    const pool = INTERVIEW_QUESTIONS.filter(
      (i) => (category === 'All' || i.category === category) && (difficulty === 'All' || i.difficulty === difficulty)
    );
    const chosen = pool[Math.floor(Math.random() * pool.length)] || INTERVIEW_QUESTIONS[0];
    setRandomId(chosen.id);
    setRevealedIds((prev) => ({ ...prev, [chosen.id]: false }));
  };

  const handleQuickVoiceQuiz = () => {
    const pool = INTERVIEW_QUESTIONS.filter(
      (i) => (category === 'All' || i.category === category) && (difficulty === 'All' || i.difficulty === difficulty)
    );
    const chosen = pool[Math.floor(Math.random() * pool.length)] || INTERVIEW_QUESTIONS[0];
    setRandomId(chosen.id);
    setPracticeId(chosen.id);
    setRevealedIds((prev) => ({ ...prev, [chosen.id]: false }));
    speakQuestionAloud(chosen.question);
  };

  const learnedCount = Object.values(interviewProgress).filter((i) => i.learned).length;
  const bookmarkedCount = Object.values(interviewProgress).filter((i) => i.bookmarked).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
            Interview Question Bank
          </h1>
          <p className="text-xs text-zinc-500 tabular-nums">
            {INTERVIEW_CATEGORIES.length} fresher categories · {INTERVIEW_QUESTIONS.length} questions · {learnedCount} learned · {bookmarkedCount} bookmarked
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleQuickVoiceQuiz}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium transition-colors"
          >
            <Mic className="w-3.5 h-3.5" />
            Quick Voice Quiz
          </button>
          <button
            onClick={handleRandom}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <Shuffle className="w-3.5 h-3.5" />
            {randomId ? 'Show All Questions' : 'Random Question'}
          </button>
          <button
            onClick={() => setRevisionMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              revisionMode
                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                : 'border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            {revisionMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            Revision Mode
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setRandomId(null);
            }}
            placeholder="Search keyword, topic, or question..."
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] pl-9 pr-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setRandomId(null);
          }}
          className="md:col-span-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
        >
          <option value="All">All {INTERVIEW_CATEGORIES.length} Categories</option>
          {INTERVIEW_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={difficulty}
          onChange={(e) => {
            setDifficulty(e.target.value);
            setRandomId(null);
          }}
          className="md:col-span-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
        >
          <option value="All">All Levels</option>
          <option value="Basic">Basic</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
        <button
          onClick={() => {
            setOnlyBookmarked((v) => !v);
            setRandomId(null);
          }}
          className={`md:col-span-2 rounded-lg text-xs font-medium transition-colors px-3 py-2 ${
            onlyBookmarked
              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
              : 'border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Bookmarked ({bookmarkedCount})
        </button>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-10 text-center text-sm text-zinc-500">
            No interview questions match your current filters.
          </div>
        ) : (
          filtered.map((item) => {
            const state = interviewProgress[item.id];
            const isRevealed = revisionMode ? Boolean(revealedIds[item.id]) : revealedIds[item.id] !== false;
            const isPracticing = practiceId === item.id;
            const isListening = listeningId === item.id;
            const draftAnswer = answersById[item.id] || '';
            const evalRes = evalsById[item.id];
            const evalError = evalErrorById[item.id];
            const isEvaluating = evaluatingId === item.id;
            const speechMetrics = countSpeechMetrics(draftAnswer, durationById[item.id] || 0);

            return (
              <div
                key={item.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5 md:p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-zinc-500">
                      {item.category} · {item.difficulty}
                      {item.frequentFresher ? ' · Frequently Asked' : ''}
                    </p>
                    <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.question}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => speakQuestionAloud(item.question)}
                      title="Listen to question"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Listen
                    </button>
                    <button
                      onClick={() => {
                        if (isPracticing) {
                          if (isListening) stopListening();
                          setPracticeId(null);
                        } else {
                          setPracticeId(item.id);
                          setRevealedIds((prev) => ({ ...prev, [item.id]: false }));
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        isPracticing
                          ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-amber-500/40 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10'
                      }`}
                    >
                      <Mic className="w-3.5 h-3.5" />
                      {isPracticing ? 'Close Practice' : 'Practice Speaking'}
                    </button>
                    <button
                      onClick={() => setRevealedIds((prev) => ({ ...prev, [item.id]: !isRevealed }))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {isRevealed ? 'Hide' : 'Reveal'}
                    </button>
                    <button
                      onClick={() => toggleInterviewFlag(item.id, item.category, 'bookmarked')}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        state?.bookmarked
                          ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                      title="Bookmark question"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => toggleInterviewFlag(item.id, item.category, 'learned')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs transition-colors ${
                        state?.learned
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {state?.learned ? 'Learned' : 'Mark Learned'}
                    </button>
                  </div>
                </div>

                {/* Inline Voice / Typed Answer Practice Panel */}
                {isPracticing && (
                  <div className="rounded-lg border border-amber-500/30 bg-zinc-50 dark:bg-[#0f1115] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                        Speak your answer aloud (or type below if your browser lacks microphone support)
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-500 tabular-nums">
                        <span>{speechMetrics.wordCount} words</span>
                        {speechMetrics.fillerCount > 0 && (
                          <span>· {speechMetrics.fillerCount} filler words</span>
                        )}
                        {speechMetrics.durationSeconds > 0 && (
                          <span>· {speechMetrics.durationSeconds}s</span>
                        )}
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      value={draftAnswer}
                      onChange={(e) => setAnswersById((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="Click 'Speak Answer' and talk clearly in English, or type your answer here..."
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#14161a] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => toggleSpeaking(item.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                          isListening
                            ? 'bg-rose-600 hover:bg-rose-500 text-white'
                            : 'border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#181a20] text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                        {isListening ? 'Stop Listening' : 'Speak Answer'}
                      </button>

                      <button
                        onClick={() => handleEvaluateAnswer(item)}
                        disabled={isEvaluating}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium disabled:opacity-50"
                      >
                        {isEvaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                        Evaluate My Answer
                      </button>
                    </div>

                    {evalError && (
                      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                        {evalError}
                      </div>
                    )}

                    {evalRes && (
                      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-200 dark:border-zinc-800">
                          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {evalRes.verdict}
                          </span>
                          <span className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                            {evalRes.scoreOutOf10} / 10
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="space-y-1">
                            <p className="font-medium text-emerald-600 dark:text-emerald-400">What you got right</p>
                            <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">{evalRes.whatYouGotRight}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="font-medium text-amber-600 dark:text-amber-400">What&rsquo;s missing</p>
                            <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">{evalRes.whatsMissing}</p>
                          </div>
                        </div>

                        <div className="text-xs space-y-1">
                          <p className="font-medium text-zinc-500">Grammar &amp; Clarity Tip</p>
                          <p className="text-zinc-700 dark:text-zinc-300">{evalRes.grammarAndClarityTip}</p>
                        </div>

                        <div className="text-xs space-y-1 rounded-lg bg-amber-500/5 border border-amber-500/20 p-3">
                          <p className="font-medium text-amber-700 dark:text-amber-400">Stronger Interview Answer</p>
                          <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed">{evalRes.betterInterviewAnswer}</p>
                        </div>

                        <div className="text-xs space-y-1">
                          <p className="font-medium text-zinc-500">Simple Explanation</p>
                          <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">{evalRes.simpleExplanation}</p>
                        </div>

                        {evalRes.speechNote && (
                          <p className="text-[11px] text-zinc-500">
                            <strong>Speaking note:</strong> {evalRes.speechNote}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {isRevealed && (
                  <div className="space-y-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                    <div>
                      <p className="text-[11px] font-medium text-zinc-500 mb-1">Simple English Interview Answer</p>
                      <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">{item.answerEn}</p>
                    </div>
                    <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-3">
                      <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400 mb-1">
                        Simple Beginner Explanation
                      </p>
                      <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">{item.explanationGu}</p>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      <strong className="text-zinc-800 dark:text-zinc-200">Real-world example:</strong>{' '}
                      {item.realWorldExample}
                    </p>
                    <p className="text-xs text-zinc-500">
                      <strong className="text-zinc-700 dark:text-zinc-300">Keywords:</strong>{' '}
                      {item.keywords.join(' · ')}
                    </p>
                    {item.followUpQuestions.length > 0 && (
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">
                        <strong className="text-zinc-800 dark:text-zinc-200">Common follow-ups:</strong>{' '}
                        {item.followUpQuestions.join(' / ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
