import { Document, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';
import { useState } from 'react';
import { Download, Loader2, Upload } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { analyzeResumeApi, type ResumeAnalyzeResponse } from '../lib/api';

export function ResumeAnalyzerView() {
  const { recordResumeAnalysis, resumeAnalyses } = useAcademy();

  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [targetRole, setTargetRole] = useState('Java Backend Developer (Fresher)');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResumeAnalyzeResponse | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && resumeText.trim().length < 30) {
      setError('Please upload a PDF/DOCX/TXT resume or paste at least a short resume draft.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      if (file) formData.append('resume', file);
      formData.append('resumeText', resumeText);
      formData.append('targetRole', targetRole);
      formData.append('jobDescription', jobDescription);

      const res = await analyzeResumeApi(formData);
      setResult(res);
      await recordResumeAnalysis({
        fileName: res.fileName,
        targetRole: res.targetRole,
        atsEstimateScore: res.atsEstimateScore,
        summary: res.improvedSummary,
        missingKeywords: res.recommendedKeywords,
        suggestions: res.shouldAdd,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resume analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = () => {
    if (!result) return;
    const pdf = new jsPDF();
    pdf.setFontSize(14);
    pdf.text(`Improved Resume Draft - ${result.targetRole}`, 14, 18);
    pdf.setFontSize(10);
    const lines = pdf.splitTextToSize(result.fullImprovedDraft, 180);
    pdf.text(lines, 14, 28);
    pdf.save('improved-java-backend-resume.pdf');
  };

  const downloadDocx = async () => {
    if (!result) return;
    const paragraphs = result.fullImprovedDraft
      .split('\n')
      .map((line) => new Paragraph({ children: [new TextRun({ text: line, size: 22 })] }));
    const doc = new Document({ sections: [{ children: paragraphs }] });
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'improved-java-backend-resume.docx';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          AI Resume Analyzer
        </h1>
        <p className="text-xs text-zinc-500">
          Upload PDF / DOCX / TXT or paste text · Estimated ATS compatibility scores are guidance only, never guaranteed company ATS scores.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Target Role</label>
              <input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Upload Resume (PDF / DOCX / TXT)</label>
              <label className="flex items-center gap-2 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer hover:border-amber-500">
                <Upload className="w-4 h-4 shrink-0" />
                <span className="truncate">{file ? file.name : 'Select file (max 5MB)'}</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">
              Or Paste Resume Text
            </label>
            <textarea
              rows={5}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your current resume here if you don't have a file handy..."
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">
              Optional Job Description (for keyword match)
            </label>
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the target job description to check missing keywords..."
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>

          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Analyzing Resume...' : 'Analyze Resume'}
          </button>
        </form>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-3">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Past Analyses
          </h2>
          {resumeAnalyses.length === 0 ? (
            <p className="text-xs text-zinc-500">Your resume review history will appear here.</p>
          ) : (
            resumeAnalyses.map((r) => (
              <div key={r.id} className="pb-3 border-b border-zinc-200 dark:border-zinc-800 last:border-0 text-xs space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">{r.fileName}</span>
                  <span className="font-mono text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                    ~{r.atsEstimateScore}/100
                  </span>
                </div>
                <p className="text-zinc-500 truncate">{r.targetRole}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {result && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div>
              <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Analysis Report — {result.fileName}
              </h2>
              <p className="text-xs text-zinc-500">
                Estimated scores only (not guaranteed results from any specific company ATS). No experience was invented.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={downloadPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <Download className="w-3.5 h-3.5" />
                PDF
              </button>
              <button
                onClick={downloadDocx}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5" />
                DOCX
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181a20] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">Est. ATS Score</p>
              <p className="font-mono text-2xl font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                {result.atsEstimateScore}/100
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181a20] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">Skills Match</p>
              <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {result.skillsMatchScore}/100
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181a20] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">Keyword Match</p>
              <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {result.keywordMatchScore}/100
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-4 space-y-1">
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">Key Resume Takeaway</p>
            <p className="text-sm text-zinc-800 dark:text-zinc-200">{result.gujaratiOverview}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg border border-emerald-500/25 bg-emerald-500/5 space-y-1.5">
              <p className="font-semibold text-emerald-700 dark:text-emerald-400">What to ADD</p>
              <ul className="list-disc list-inside space-y-1">{result.shouldAdd.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
            <div className="p-4 rounded-lg border border-rose-500/25 bg-rose-500/5 space-y-1.5">
              <p className="font-semibold text-rose-700 dark:text-rose-400">What to REMOVE</p>
              <ul className="list-disc list-inside space-y-1">{result.shouldRemove.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
            <div className="p-4 rounded-lg border border-amber-500/25 bg-amber-500/5 space-y-1.5">
              <p className="font-semibold text-amber-700 dark:text-amber-400">What to MODIFY</p>
              <ul className="list-disc list-inside space-y-1">{result.shouldModify.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
          </div>

          <div className="text-xs space-y-2">
            <p className="font-medium text-zinc-500">Missing Technical Skills &amp; Keywords</p>
            <p className="text-zinc-800 dark:text-zinc-200">
              {Array.from(new Set([...result.missingTechnicalSkills, ...result.recommendedKeywords])).join(' · ')}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-500">Improved Resume Draft (editable facts preserved)</p>
            <pre className="rounded-lg bg-zinc-950 text-zinc-100 p-4 text-xs font-mono whitespace-pre-wrap overflow-x-auto">
              {result.fullImprovedDraft}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
