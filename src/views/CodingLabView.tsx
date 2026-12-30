import Editor from '@monaco-editor/react';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Play,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { CODING_QUESTIONS } from '../data/codingQuestions';
import { reviewCodeApi, runCodeApi } from '../lib/api';
import type { CodeLanguage, CodeReviewResponse, CodeRunResponse } from '../types';

const PAGE_SIZE = 25;

const DEFAULT_SNIPPETS: Record<CodeLanguage, string> = {
  java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello Java Backend Developer!");\n    }\n}`,
  javascript: `console.log("Hello from Node.js Sandbox!");\nconst arr = [1, 2, 3, 4];\nconsole.log("Squares:", arr.map(n => n * n));`,
  python: `nums = [10, 20, 30]\nprint("Sum:", sum(nums))`,
  sql: `SELECT name, role, salary FROM employees ORDER BY salary DESC LIMIT 5;`,
  mongodb: `db.users.find({ experience: 0 }, { name: 1, city: 1, skills: 1 })`,
};

export function CodingLabView() {
  const {
    selectedCodingId,
    openCodingQuestion,
    theme,
    runtimeStatus,
    codingSubmissions,
    recordCodingSubmission,
    notify,
  } = useAcademy();

  const question = CODING_QUESTIONS.find((q) => q.id === selectedCodingId) || CODING_QUESTIONS[0];
  const [language, setLanguage] = useState<CodeLanguage>(question.language);
  const [code, setCode] = useState<string>(question.starterCode);
  const [customInput, setCustomInput] = useState<string>(question.sampleInput);
  const [activeTab, setActiveTab] = useState<'console' | 'review' | 'dryrun' | 'solution' | 'history'>('console');
  const [running, setRunning] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [runResult, setRunResult] = useState<CodeRunResponse | null>(null);
  const [review, setReview] = useState<CodeReviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Filters & pagination for 500+ questions
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [subCategoryFilter, setSubCategoryFilter] = useState<string>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    setLanguage(question.language);
    setCode(question.starterCode);
    setCustomInput(question.sampleInput);
    setRunResult(null);
    setReview(null);
    setError(null);
  }, [question.id]);

  const categories = ['All', 'Java', 'Spring Boot', 'Microservices', 'SQL', 'MongoDB', 'JavaScript', 'Python'];

  const subCategories = useMemo(() => {
    const base =
      categoryFilter === 'All'
        ? CODING_QUESTIONS
        : CODING_QUESTIONS.filter((q) => q.category === categoryFilter);
    return ['All', ...Array.from(new Set(base.map((q) => q.subCategory))).sort()];
  }, [categoryFilter]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CODING_QUESTIONS.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (subCategoryFilter !== 'All' && item.subCategory !== subCategoryFilter) return false;
      if (difficultyFilter !== 'All' && item.difficulty !== difficultyFilter) return false;
      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          item.subCategory.toLowerCase().includes(q) ||
          item.problemStatement.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [categoryFilter, subCategoryFilter, difficultyFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedQuestions = useMemo(
    () => filteredQuestions.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredQuestions, safePage]
  );

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [categoryFilter, subCategoryFilter, difficultyFilter, searchQuery]);

  // If user jumps to a coding question via global search, ensure page contains it
  useEffect(() => {
    const idx = filteredQuestions.findIndex((q) => q.id === question.id);
    if (idx >= 0) {
      const targetPage = Math.floor(idx / PAGE_SIZE) + 1;
      if (targetPage !== page) setPage(targetPage);
    }
  }, [question.id]);

  const solvedCount = useMemo(() => {
    const ids = new Set(codingSubmissions.filter((s) => s.status === 'solved').map((s) => s.questionId));
    return ids.size;
  }, [codingSubmissions]);

  const handleRun = async () => {
    setRunning(true);
    setError(null);
    setActiveTab('console');
    try {
      const result = await runCodeApi(language, code, customInput);
      setRunResult(result);
      if (result.runtimeAvailable) {
        await recordCodingSubmission({
          questionId: question.id,
          questionTitle: question.title,
          language,
          code,
          status: result.ok ? 'solved' : 'error',
          outputSummary: (result.stdout || result.stderr || '').slice(0, 500),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code execution request failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleAiReview = async () => {
    setReviewing(true);
    setError(null);
    setActiveTab('review');
    try {
      const res = await reviewCodeApi({
        language,
        questionTitle: question.title,
        problemStatement: question.problemStatement,
        code,
        customInput,
        expectedOutput: question.expectedOutput,
      });
      setReview(res);
      await recordCodingSubmission({
        questionId: question.id,
        questionTitle: question.title,
        language,
        code,
        status: res.isCorrect ? 'solved' : 'attempted',
        outputSummary: res.expectedOutput.slice(0, 500),
        aiScore: res.scoreOutOf10,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Code Review failed.');
    } finally {
      setReviewing(false);
    }
  };

  const handleLanguageChange = (nextLang: CodeLanguage) => {
    setLanguage(nextLang);
    setRunResult(null);
    if (nextLang !== question.language) {
      setCode(DEFAULT_SNIPPETS[nextLang]);
    } else {
      setCode(question.starterCode);
    }
  };

  const monacoLang = language === 'mongodb' ? 'javascript' : language;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
            Coding Practice Lab
          </h1>
          <p className="text-xs text-zinc-500 tabular-nums">
            {CODING_QUESTIONS.length} problems · {solvedCount} solved · Java, Spring Boot, Microservices, SQL, MongoDB, JS &amp; Python
          </p>
        </div>
        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setCategoryFilter(cat);
                setSubCategoryFilter('All');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Search + SubCategory + Difficulty Bar */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${CODING_QUESTIONS.length} coding problems...`}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] pl-9 pr-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <select
          value={subCategoryFilter}
          onChange={(e) => setSubCategoryFilter(e.target.value)}
          className="md:col-span-4 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
        >
          {subCategories.map((sc) => (
            <option key={sc} value={sc}>
              {sc === 'All' ? 'All Topics' : sc}
            </option>
          ))}
        </select>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="md:col-span-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
        >
          <option value="All">All Difficulties</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Problem List with Pagination */}
        <aside className="xl:col-span-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-500 tabular-nums">
            <span>{filteredQuestions.length} matching problems</span>
            <span>
              Page {safePage} / {totalPages}
            </span>
          </div>
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800 max-h-[65vh] overflow-y-auto">
            {paginatedQuestions.length === 0 ? (
              <p className="p-6 text-xs text-center text-zinc-500">No problems match your filters.</p>
            ) : (
              paginatedQuestions.map((q) => {
                const active = q.id === question.id;
                const solved = codingSubmissions.some((s) => s.questionId === q.id && s.status === 'solved');
                return (
                  <button
                    key={q.id}
                    onClick={() => openCodingQuestion(q.id)}
                    className={`w-full p-3.5 text-left transition-colors space-y-1 ${
                      active ? 'bg-amber-500/10' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
                        {q.title}
                      </p>
                      {solved && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />}
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      {q.category} · {q.difficulty} · {q.subCategory}
                    </p>
                  </button>
                );
              })
            )}
          </div>
          {totalPages > 1 && (
            <div className="px-3 py-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <span className="text-[11px] text-zinc-500 tabular-nums">
                {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredQuestions.length)} of{' '}
                {filteredQuestions.length}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </aside>

        {/* Editor + Output Workspace */}
        <div className="xl:col-span-9 space-y-5">
          {/* Problem Brief */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {question.title}
              </h2>
              <span className="text-xs text-zinc-500">
                {question.category} · {question.subCategory} · {question.difficulty}
              </span>
            </div>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {question.problemStatement}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-[#0f1115] border border-zinc-200 dark:border-zinc-800">
                <span className="text-zinc-500">Sample Input: </span>
                <span className="font-mono text-zinc-800 dark:text-zinc-200">{question.sampleInput}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-[#0f1115] border border-zinc-200 dark:border-zinc-800">
                <span className="text-zinc-500">Expected Output: </span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">{question.expectedOutput}</span>
              </div>
            </div>
          </div>

          {/* Honest Runtime Notice for Java */}
          {language === 'java' && runtimeStatus && !runtimeStatus.runtimes.java && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                <strong>Honest Runtime Note:</strong> No local JDK (<code>javac</code>/<code>java</code>) is installed in this hosting container, so clicking &ldquo;Run Code&rdquo; will not pretend Java executed. Click <strong>AI Review &amp; Dry Run</strong> to verify syntax, logic, variable trace, expected output, and a simple English explanation. JavaScript, Python 3, SQL (SQLite), and MongoDB Sandbox run live.
              </p>
            </div>
          )}

          {/* Monaco Editor Shell */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value as CodeLanguage)}
                  className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100"
                >
                  <option value="java">Java</option>
                  <option value="javascript">JavaScript (Live)</option>
                  <option value="python">Python 3 (Live)</option>
                  <option value="sql">SQL (Live SQLite)</option>
                  <option value="mongodb">MongoDB (Practice Sandbox)</option>
                </select>
                <button
                  onClick={() => setCode(question.starterCode)}
                  title="Reset code"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(code);
                    notify('Code copied.');
                  }}
                  title="Copy code"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRun}
                  disabled={running}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 disabled:opacity-50"
                >
                  {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  Run Code
                </button>
                <button
                  onClick={handleAiReview}
                  disabled={reviewing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium disabled:opacity-50"
                >
                  {reviewing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  AI Review &amp; Dry Run
                </button>
              </div>
            </div>

            <div className="h-[340px]">
              <Editor
                height="100%"
                language={monacoLang}
                value={code}
                theme={theme === 'dark' ? 'vs-dark' : 'light'}
                onChange={(val) => setCode(val ?? '')}
                options={{
                  fontSize: 13,
                  fontFamily: 'JetBrains Mono, monospace',
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  padding: { top: 14, bottom: 14 },
                  wordWrap: 'on',
                  automaticLayout: true,
                }}
              />
            </div>

            <div className="px-4 py-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0f1115]">
              <label className="text-[11px] font-medium text-zinc-500 mr-2">Custom Stdin Input:</label>
              <input
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                className="w-full sm:w-96 mt-1 sm:mt-0 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#14161a] px-2.5 py-1 text-xs font-mono text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          {/* Output / AI Review / Dry Run / Solution / History Tabs */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] overflow-hidden">
            <div className="px-4 py-2 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-1 overflow-x-auto">
              {(
                [
                  ['console', 'Output Console'],
                  ['review', 'AI Code Review'],
                  ['dryrun', 'Dry Run Table'],
                  ['solution', 'Solution & Guide'],
                  ['history', `Saved History (${codingSubmissions.length})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    activeTab === id
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-5 space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              {activeTab === 'console' && (
                <div className="space-y-3">
                  {!runResult ? (
                    <p className="text-xs text-zinc-500">
                      Click <strong>Run Code</strong> to execute in the sandbox, or <strong>AI Review &amp; Dry Run</strong> for Java/Spring/Microservices analysis.
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
                        <span>
                          Mode: {runResult.executionMode} · Status:{' '}
                          <strong className={runResult.ok ? 'text-emerald-500' : 'text-amber-500'}>
                            {runResult.runtimeAvailable ? (runResult.ok ? 'Success' : 'Error') : 'Runtime Not Installed'}
                          </strong>
                        </span>
                        <span className="font-mono tabular-nums">{runResult.executionTimeMs} ms</span>
                      </div>
                      {runResult.message && (
                        <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg p-3">
                          {runResult.message}
                        </p>
                      )}
                      {runResult.stdout && (
                        <pre className="rounded-lg bg-zinc-950 text-emerald-400 p-4 text-xs font-mono overflow-x-auto whitespace-pre-wrap">
                          {runResult.stdout}
                        </pre>
                      )}
                      {runResult.stderr && (
                        <pre className="rounded-lg bg-rose-950/60 text-rose-200 p-4 text-xs font-mono overflow-x-auto whitespace-pre-wrap">
                          {runResult.stderr}
                        </pre>
                      )}
                      {runResult.tableData && (
                        <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                          <table className="w-full text-left text-xs font-mono">
                            <thead className="bg-zinc-50 dark:bg-[#181a20] text-zinc-500">
                              <tr>
                                {runResult.tableData.columns.map((col) => (
                                  <th key={col} className="px-3 py-2 font-medium">
                                    {col}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                              {runResult.tableData.rows.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  {runResult.tableData!.columns.map((col) => (
                                    <td key={col} className="px-3 py-2 text-zinc-800 dark:text-zinc-200 tabular-nums">
                                      {String(row[col] ?? '')}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {activeTab === 'review' && (
                <div className="space-y-4">
                  {!review ? (
                    <p className="text-xs text-zinc-500">
                      Click <strong>AI Review &amp; Dry Run</strong> to get syntax/logic checks, exact wrong line, corrected code, optimizations, and a simple beginner explanation.
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200 dark:border-zinc-800">
                        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {review.isCorrect ? 'Code looks correct!' : 'Needs Fixes'}
                        </span>
                        <span className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                          Score: {review.scoreOutOf10} / 10
                        </span>
                      </div>

                      <div className="rounded-lg bg-amber-500/5 border border-amber-500/25 p-4 space-y-1">
                        <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                          Simple English Explanation
                        </p>
                        <p className="text-sm text-zinc-800 dark:text-zinc-200">
                          {review.correctedExplanationGu}
                        </p>
                        {!review.isCorrect && (
                          <p className="text-xs text-rose-700 dark:text-rose-300 pt-1">
                            What went wrong: {review.whyWrongGu}
                          </p>
                        )}
                      </div>

                      {(review.syntaxErrors.length > 0 || review.logicalErrors.length > 0) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800">
                            <p className="font-medium text-rose-600 dark:text-rose-400 mb-1">Syntax Errors</p>
                            {review.syntaxErrors.length ? (
                              <ul className="list-disc list-inside space-y-1">
                                {review.syntaxErrors.map((e, i) => <li key={i}>{e}</li>)}
                              </ul>
                            ) : (
                              <p className="text-zinc-500">None found.</p>
                            )}
                          </div>
                          <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800">
                            <p className="font-medium text-amber-600 dark:text-amber-400 mb-1">Logical Errors</p>
                            {review.logicalErrors.length ? (
                              <ul className="list-disc list-inside space-y-1">
                                {review.logicalErrors.map((e, i) => <li key={i}>{e}</li>)}
                              </ul>
                            ) : (
                              <p className="text-zinc-500">None found.</p>
                            )}
                          </div>
                        </div>
                      )}

                      {review.incorrectLine && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-mono">
                          Line to check: {review.incorrectLine}
                        </p>
                      )}

                      <div className="space-y-1">
                        <p className="text-xs font-medium text-zinc-500">Corrected / Clean Code</p>
                        <pre className="rounded-lg bg-zinc-950 text-zinc-100 p-4 text-xs font-mono overflow-x-auto">
                          <code>{review.correctedCode}</code>
                        </pre>
                      </div>

                      <div className="text-xs text-zinc-600 dark:text-zinc-400">
                        <strong>Expected Output:</strong>{' '}
                        <span className="font-mono text-emerald-600 dark:text-emerald-400">{review.expectedOutput}</span>
                      </div>

                      {review.optimizations && review.optimizations.length > 0 && (
                        <div className="text-xs space-y-1">
                          <p className="font-medium text-zinc-500">Optimization Suggestions</p>
                          <ul className="list-disc list-inside text-zinc-700 dark:text-zinc-300 space-y-0.5">
                            {review.optimizations.map((opt, i) => <li key={i}>{opt}</li>)}
                          </ul>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {activeTab === 'dryrun' && (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-500">
                    {review?.dryRunSteps?.length
                      ? 'AI-generated step-by-step trace for your submitted code:'
                      : 'Reference step-by-step dry run for this problem:'}
                  </p>
                  <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-zinc-50 dark:bg-[#181a20] text-zinc-500">
                        <tr>
                          <th className="px-3 py-2 font-medium w-12">Step</th>
                          <th className="px-3 py-2 font-medium">Action / Loop</th>
                          <th className="px-3 py-2 font-medium">Variables</th>
                          <th className="px-3 py-2 font-medium">Simple Explanation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                        {(review?.dryRunSteps?.length ? review.dryRunSteps : question.dryRun).map((row) => (
                          <tr key={row.step}>
                            <td className="px-3 py-2.5 font-mono tabular-nums text-zinc-500">{row.step}</td>
                            <td className="px-3 py-2.5 font-medium text-zinc-900 dark:text-zinc-100">{row.action}</td>
                            <td className="px-3 py-2.5 font-mono text-amber-700 dark:text-amber-300">{row.variables}</td>
                            <td className="px-3 py-2.5 text-zinc-700 dark:text-zinc-300">
                              {row.explanationGu}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'solution' && (
                <div className="space-y-4">
                  <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">{question.explanationEn}</p>
                  <pre className="rounded-lg bg-zinc-950 text-zinc-100 p-4 text-xs font-mono overflow-x-auto">
                    <code>{question.solutionCode}</code>
                  </pre>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="font-medium text-rose-600 dark:text-rose-400 mb-1">Common Mistakes</p>
                      <ul className="list-disc list-inside space-y-1 text-zinc-700 dark:text-zinc-300">
                        {question.commonMistakes.map((m, i) => <li key={i}>{m}</li>)}
                      </ul>
                    </div>
                    <div>
                      <p className="font-medium text-zinc-500 mb-1">Related Interview Questions</p>
                      <ul className="list-disc list-inside space-y-1 text-zinc-700 dark:text-zinc-300">
                        {question.relatedInterviewQuestions.map((iq, i) => <li key={i}>{iq}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'history' && (
                <div className="space-y-2">
                  {codingSubmissions.length === 0 ? (
                    <p className="text-xs text-zinc-500">No submissions saved yet.</p>
                  ) : (
                    codingSubmissions.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-3 py-2.5 border-b border-zinc-200 dark:border-zinc-800 last:border-0 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-zinc-900 dark:text-zinc-100 truncate">{s.questionTitle}</p>
                          <p className="text-zinc-500">
                            {s.language} · {s.status} {s.aiScore !== undefined ? `· Score ${s.aiScore}/10` : ''}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            openCodingQuestion(s.questionId);
                            setCode(s.code);
                            setLanguage(s.language);
                          }}
                          className="text-amber-600 dark:text-amber-400 hover:underline shrink-0"
                        >
                          Load Code
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
