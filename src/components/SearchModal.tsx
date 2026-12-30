import { useMemo, useState } from 'react';
import { BookOpen, Code2, GraduationCap, Search, X } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { CODING_QUESTIONS } from '../data/codingQuestions';
import { ALL_TOPICS } from '../data/curriculum';
import { INTERVIEW_QUESTIONS } from '../data/interviewBank';

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { openTopic, openCodingQuestion, setActiveView } = useAcademy();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        topics: ALL_TOPICS.slice(0, 4),
        coding: CODING_QUESTIONS.slice(0, 3),
        interviews: INTERVIEW_QUESTIONS.slice(0, 3),
      };
    }
    return {
      topics: ALL_TOPICS.filter(
        (t) => t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q)
      ).slice(0, 6),
      coding: CODING_QUESTIONS.filter(
        (c) => c.title.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
      ).slice(0, 4),
      interviews: INTERVIEW_QUESTIONS.filter(
        (iq) => iq.question.toLowerCase().includes(q) || iq.category.toLowerCase().includes(q)
      ).slice(0, 4),
    };
  }, [query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] overflow-hidden shadow-2xl">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Java topics, Spring Boot, coding labs, or interview questions..."
            className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
          />
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-200">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {results.topics.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-xs font-medium text-zinc-500">Learning Academy</p>
              {results.topics.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    openTopic(t.id);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
                >
                  <GraduationCap className="w-4 h-4 text-amber-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{t.title}</p>
                    <p className="text-xs text-zinc-500 truncate">{t.summary}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.coding.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-xs font-medium text-zinc-500">Coding Practice Lab</p>
              {results.coding.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    openCodingQuestion(c.id);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
                >
                  <Code2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{c.title}</p>
                    <p className="text-xs text-zinc-500 truncate">
                      {c.category} · {c.difficulty}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.interviews.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-xs font-medium text-zinc-500">Interview Question Bank</p>
              {results.interviews.map((iq) => (
                <button
                  key={iq.id}
                  onClick={() => {
                    setActiveView('interview-bank');
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-sky-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{iq.question}</p>
                    <p className="text-xs text-zinc-500 truncate">
                      {iq.category} · {iq.difficulty}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.topics.length === 0 && results.coding.length === 0 && results.interviews.length === 0 && (
            <p className="text-sm text-zinc-500 text-center py-8">No matching topics or questions found.</p>
          )}
        </div>
      </div>
    </div>
  );
}
