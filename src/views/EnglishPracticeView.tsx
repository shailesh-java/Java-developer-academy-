import { useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { englishTutorApi, type EnglishTutorResponse } from '../lib/api';

const MODES = [
  'Daily Conversation',
  'Java Interview Speaking',
  'HR Interview Speaking',
  'Grammar & Sentence Fix',
] as const;

interface ChatMessage {
  role: 'user' | 'tutor';
  text: string;
  details?: EnglishTutorResponse;
}

interface SpeechRec {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function EnglishPracticeView() {
  const [mode, setMode] = useState<(typeof MODES)[number]>('Java Interview Speaking');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRec | null>(null);

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-IN';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch {
      // Optional TTS fallback
    }
  };

  const toggleMic = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRec;
      webkitSpeechRecognition?: new () => SpeechRec;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setError('Microphone speech-to-text is unavailable in this browser. Type your sentence instead.');
      return;
    }
    setError(null);
    const r = new SR();
    r.lang = 'en-IN';
    r.interimResults = false;
    r.onresult = (e) => {
      const txt = e.results[0]?.[0]?.transcript || '';
      setInput((prev) => (prev ? `${prev} ${txt}` : txt));
    };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    recRef.current = r;
    r.start();
    setListening(true);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const userText = input.trim();
    setInput('');
    setLoading(true);
    setError(null);

    const history = messages.map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, { role: 'user', text: userText }]);

    try {
      const words = userText.split(/\s+/).filter(Boolean);
      const fillers = words.filter((w) => /^(um+|uh+|like|basically)$/i.test(w)).length;
      const res = await englishTutorApi({
        mode,
        history,
        userMessage: userText,
        speechMetrics: { wordCount: words.length, fillerCount: fillers },
      });
      setMessages((prev) => [...prev, { role: 'tutor', text: res.tutorReplyEn, details: res }]);
      speak(res.tutorReplyEn);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'English tutor request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
            English Speaking Practice
          </h1>
          <p className="text-xs text-zinc-500">
            Gentle grammar correction · Better interview phrasing · Vocabulary &amp; pronunciation tips
          </p>
        </div>
        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900">
          {MODES.map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                mode === m
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] flex flex-col min-h-[480px]">
        <div className="flex-1 p-5 space-y-5 overflow-y-auto max-h-[60vh]">
          {messages.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-display text-base font-medium text-zinc-900 dark:text-zinc-100">
                Start speaking or typing in English — mistakes are totally okay!
              </p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Example: &ldquo;Hello sir, I am BCA graduate and I am learning Java Spring Boot for getting good MNC job.&rdquo;
              </p>
            </div>
          ) : (
            messages.map((msg, i) =>
              msg.role === 'user' ? (
                <div key={i} className="flex justify-end">
                  <div className="max-w-lg rounded-xl bg-amber-600 text-white px-4 py-2.5 text-sm">
                    {msg.text}
                  </div>
                </div>
              ) : (
                <div key={i} className="space-y-3 max-w-2xl rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#181a20] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed">{msg.text}</p>
                    <button
                      onClick={() => speak(msg.text)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700 shrink-0"
                      title="Listen again"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  {msg.details && (
                    <div className="space-y-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-700/70 text-xs">
                      <p className="text-amber-700 dark:text-amber-300">
                        Simple takeaway: {msg.details.tutorReplyGu}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="p-2.5 rounded-lg bg-white dark:bg-[#111216] border border-zinc-200 dark:border-zinc-800">
                          <p className="text-zinc-500 mb-0.5">Corrected Sentence</p>
                          <p className="text-zinc-900 dark:text-zinc-100">{msg.details.correctedSentence}</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white dark:bg-[#111216] border border-zinc-200 dark:border-zinc-800">
                          <p className="text-emerald-600 dark:text-emerald-400 mb-0.5">Better Interview Version</p>
                          <p className="text-zinc-900 dark:text-zinc-100">{msg.details.betterProfessionalVersion}</p>
                        </div>
                      </div>
                      <p className="text-zinc-600 dark:text-zinc-400">
                        Grammar Tip: {msg.details.grammarTipGu}
                      </p>
                      {msg.details.pronunciationTips && msg.details.pronunciationTips.length > 0 && (
                        <p className="text-zinc-500">
                          Pronunciation: {msg.details.pronunciationTips.join(' · ')}
                        </p>
                      )}
                      {msg.details.vocabulary?.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-zinc-500 font-medium">Vocabulary:</p>
                          <div className="flex flex-col gap-1">
                            {msg.details.vocabulary.map((v, vi) => (
                              <span key={vi} className="text-zinc-700 dark:text-zinc-300">
                                <strong>{v.word}</strong> ({v.meaningGu}) — {v.example}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            )
          )}
        </div>

        <form onSubmit={handleSend} className="p-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMic}
              className={`p-2.5 rounded-lg border shrink-0 transition-colors ${
                listening
                  ? 'bg-rose-600 border-rose-600 text-white'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
              title="Speak sentence"
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Speak or type an English sentence..."
              className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium disabled:opacity-50 shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
