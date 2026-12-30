import { useRef, useState } from 'react';
import { Loader2, Mic, MicOff, RotateCcw, Send, Square, Volume2 } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import {
  mockInterviewSummaryApi,
  mockInterviewTurnApi,
  type MockInterviewEvalResponse,
  type MockInterviewReportResponse,
} from '../lib/api';

const INTERVIEW_MODES = [
  'Java Technical Interview',
  'Spring Boot Interview',
  'Microservices Interview',
  'MongoDB Interview',
  'Full Java Backend Interview',
  'HR Interview',
  'Telephone Interview',
  'Company-Specific Interview',
  'Project-Based Interview',
];

interface CompletedTurn {
  question: string;
  answer: string;
  topic?: string;
  evaluation: MockInterviewEvalResponse;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function MockInterviewView() {
  const { recordMockInterview, mockInterviews } = useAcademy();

  const [mode, setMode] = useState(INTERVIEW_MODES[0]);
  const [context, setContext] = useState('');
  const [started, setStarted] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [currentTopic, setCurrentTopic] = useState('');
  const [answerDraft, setAnswerDraft] = useState('');
  const [turns, setTurns] = useState<CompletedTurn[]>([]);
  const [lastEval, setLastEval] = useState<MockInterviewEvalResponse | null>(null);
  const [report, setReport] = useState<MockInterviewReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [speakEnabled, setSpeakEnabled] = useState(true);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const speechStartRef = useRef<number | null>(null);

  const speakText = (text: string) => {
    if (!speakEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-IN';
      utter.rate = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      // Speech synthesis optional fallback
    }
  };

  const toggleMic = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setMicNote('Speech-to-text is not supported in this browser. You can safely type your answer below.');
      return;
    }
    setMicNote(null);
    const recognition = new SR();
    recognition.lang = 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + ' ';
      }
      setAnswerDraft(transcript.trim());
    };
    recognition.onerror = (event) => {
      setMicNote(`Microphone error (${event.error}). You can type your answer below.`);
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };
    speechStartRef.current = Date.now();
    recRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const handleStart = async () => {
    setLoading(true);
    setError(null);
    setTurns([]);
    setLastEval(null);
    setReport(null);
    setAnswerDraft('');
    try {
      const res = await mockInterviewTurnApi({
        mode,
        context,
        history: [],
        isStart: true,
      });
      setStarted(true);
      setGreeting(res.greeting);
      setCurrentQuestion(res.nextQuestion);
      setCurrentTopic(res.topic);
      speakText(`${res.greeting} ${res.nextQuestion}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start mock interview.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!answerDraft.trim()) return;
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
    }
    setLoading(true);
    setError(null);
    const trimmed = answerDraft.trim();
    const words = trimmed.split(/\s+/).filter(Boolean);
    const fillers = words.filter((w) => /^(um+|uh+|like|basically|actually)$/i.test(w)).length;
    const durationSeconds = speechStartRef.current
      ? Math.max(1, Math.round((Date.now() - speechStartRef.current) / 1000))
      : undefined;
    speechStartRef.current = null;

    try {
      const evalRes = await mockInterviewTurnApi({
        mode,
        context,
        history: turns.map((t) => ({
          question: t.question,
          answer: t.answer,
          score: t.evaluation.scoreOutOf10,
        })),
        currentQuestion,
        userAnswer: trimmed,
        speechMetrics: durationSeconds
          ? { wordCount: words.length, fillerCount: fillers, durationSeconds }
          : undefined,
      });

      const fullEval = evalRes as unknown as MockInterviewEvalResponse;
      setTurns((prev) => [
        ...prev,
        { question: currentQuestion, answer: trimmed, topic: currentTopic, evaluation: fullEval },
      ]);
      setLastEval(fullEval);
      setCurrentQuestion(fullEval.nextQuestion);
      setCurrentTopic(fullEval.nextTopic);
      setAnswerDraft('');
      speakText(`Thank you. Next question: ${fullEval.nextQuestion}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate answer.');
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = async () => {
    if (turns.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const summary = await mockInterviewSummaryApi({
        mode,
        turns: turns.map((t) => ({
          question: t.question,
          answer: t.answer,
          verdict: t.evaluation.verdict,
          scoreOutOf10: t.evaluation.scoreOutOf10,
          technicalScore: t.evaluation.technicalScore,
          communicationScore: t.evaluation.communicationScore,
          topic: t.topic,
        })),
      });
      setReport(summary);
      setStarted(false);
      await recordMockInterview({
        mode,
        overallScore: summary.overallScore,
        technicalScore: summary.technicalScore,
        communicationScore: summary.communicationScore,
        questionCount: turns.length,
        strongTopics: summary.strongTopics,
        weakTopics: summary.weakTopics,
        summary: summary.summaryEn,
        improvementPlan: summary.improvementPlan,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate final report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
            AI Mock Interview
          </h1>
          <p className="text-xs text-zinc-500">
            Voice or typed interview · Evaluates technical clarity, communication, grammar &amp; simple English feedback
          </p>
        </div>
        <button
          onClick={() => setSpeakEnabled((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium ${
            speakEnabled
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
          }`}
        >
          <Volume2 className="w-3.5 h-3.5" />
          Interviewer Voice: {speakEnabled ? 'On' : 'Off'}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {!started && !report && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Choose Interview Mode
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {INTERVIEW_MODES.map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`p-3 rounded-lg border text-left text-xs font-medium transition-colors ${
                    mode === m
                      ? 'border-amber-500 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                      : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                Optional Context (Project name, target company, or JD summary)
              </label>
              <textarea
                rows={3}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="e.g. Applying for Junior Java Developer at an MNC. My main project is a Spring Boot Student Portal with JWT & MySQL."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <button
              onClick={handleStart}
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
              {loading ? 'Starting Interview...' : `Start ${mode}`}
            </button>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-4">
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Recent Mock Interviews
            </h3>
            {mockInterviews.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Complete your first mock interview to track your technical and communication scores here.
              </p>
            ) : (
              <div className="space-y-3">
                {mockInterviews.slice(0, 6).map((m) => (
                  <div key={m.id} className="pb-3 border-b border-zinc-200 dark:border-zinc-800 last:border-0 text-xs space-y-1">
                    <div className="flex justify-between gap-2">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">{m.mode}</span>
                      <span className="font-mono text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                        {m.overallScore}/10
                      </span>
                    </div>
                    <p className="text-zinc-500 tabular-nums">
                      Tech {m.technicalScore}/10 · Comm {m.communicationScore}/10 · {m.questionCount} Qs
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {started && (
        <div className="space-y-5">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-zinc-500">
                {mode} · Question #{turns.length + 1} · Topic: {currentTopic || 'General'}
              </p>
              <button
                onClick={handleFinish}
                disabled={loading || turns.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40"
              >
                <Square className="w-3 h-3" />
                End &amp; Generate Report
              </button>
            </div>

            {turns.length === 0 && greeting && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400 italic">{greeting}</p>
            )}

            <div className="rounded-xl bg-zinc-50 dark:bg-[#181a20] border border-zinc-200 dark:border-zinc-800 p-5">
              <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-1">Interviewer Asks:</p>
              <p className="font-display text-lg font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
                {currentQuestion}
              </p>
            </div>

            {micNote && (
              <p className="text-xs text-amber-700 dark:text-amber-300">{micNote}</p>
            )}

            <textarea
              rows={4}
              value={answerDraft}
              onChange={(e) => setAnswerDraft(e.target.value)}
              placeholder="Click Speak Answer to use your microphone, or type your answer here in simple English..."
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-4 py-3 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={toggleMic}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
                  listening
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {listening ? 'Stop Recording' : 'Speak Answer'}
              </button>
              <button
                onClick={handleSubmitAnswer}
                disabled={loading || !answerDraft.trim()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {loading ? 'Evaluating...' : 'Submit Answer'}
              </button>
            </div>
          </div>

          {lastEval && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <h3 className="font-display font-semibold text-base text-zinc-900 dark:text-zinc-100">
                  Feedback on Previous Answer — {lastEval.verdict}
                </h3>
                <span className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  {lastEval.scoreOutOf10} / 10
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-medium text-zinc-500 mb-1">What was missing?</p>
                  <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">{lastEval.whatsMissing}</p>
                </div>
                <div>
                  <p className="font-medium text-zinc-500 mb-1">What was wrong?</p>
                  <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">{lastEval.whatsWrong}</p>
                </div>
              </div>
              <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-4 space-y-1">
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400">Simple Beginner Breakdown</p>
                <p className="text-sm text-zinc-800 dark:text-zinc-200">{lastEval.gujaratiExplanation}</p>
              </div>
              <div className="text-sm space-y-1">
                <p className="text-xs font-medium text-zinc-500">Correct Answer (Simple English)</p>
                <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed">{lastEval.correctAnswerEn}</p>
              </div>
              <div className="text-sm space-y-1">
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Better Way to Say It in an Interview
                </p>
                <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed">{lastEval.betterInterviewAnswer}</p>
              </div>
              <p className="text-xs text-zinc-500">
                Grammar &amp; Clarity: {lastEval.grammarAndClarityNote}
                {lastEval.speechIndicatorNote ? ` · Speech note: ${lastEval.speechIndicatorNote}` : ''}
              </p>
            </div>
          )}
        </div>
      )}

      {report && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                Final Interview Report — {mode}
              </h2>
              <p className="text-xs text-zinc-500 tabular-nums">{turns.length} questions answered</p>
            </div>
            <button
              onClick={() => {
                setReport(null);
                setTurns([]);
                setLastEval(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Practice Again
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181a20] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">Overall Score</p>
              <p className="font-mono text-2xl font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                {report.overallScore}/10
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181a20] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">Technical Score</p>
              <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {report.technicalScore}/10
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181a20] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">Communication</p>
              <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {report.communicationScore}/10
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed">{report.summaryEn}</p>
            <p className="text-amber-700 dark:text-amber-300">{report.summaryGu}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-lg border border-emerald-500/25 bg-emerald-500/5 space-y-1.5">
              <p className="font-semibold text-emerald-700 dark:text-emerald-400">Strong Topics</p>
              <ul className="list-disc list-inside space-y-1">
                {report.strongTopics.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
            <div className="p-4 rounded-lg border border-rose-500/25 bg-rose-500/5 space-y-1.5">
              <p className="font-semibold text-rose-700 dark:text-rose-400">Weak Topics to Revise</p>
              <ul className="list-disc list-inside space-y-1">
                {report.weakTopics.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
          </div>

          <div className="text-sm space-y-1">
            <p className="text-xs font-medium text-zinc-500">Improvement Plan</p>
            <p className="text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">{report.improvementPlan}</p>
          </div>
          <p className="text-xs text-zinc-500">
            Recommended next interview: <strong className="text-zinc-900 dark:text-zinc-100">{report.recommendedNextMock}</strong>
          </p>
        </div>
      )}
    </div>
  );
}
