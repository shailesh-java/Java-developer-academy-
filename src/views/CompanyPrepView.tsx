import { useState } from 'react';
import { ExternalLink, Loader2, Search } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { companyPrepApi } from '../lib/api';

export function CompanyPrepView() {
  const { recordCompanyPrep, companyPreps } = useAcademy();

  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('Junior Java Backend Developer');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [recruiterNotes, setRecruiterNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<{
    markdown: string;
    sources: Array<{ url: string; title?: string }>;
    linkedinNotice: string | null;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !role.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await companyPrepApi({
        companyName,
        role,
        websiteUrl,
        jobDescription,
        linkedinUrl,
        recruiterNotes,
      });
      setOutput(res);
      await recordCompanyPrep({
        companyName,
        role,
        websiteUrl: websiteUrl || undefined,
        summary: res.markdown.slice(0, 3500),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to prepare company brief.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          Company-Specific Interview Preparation
        </h1>
        <p className="text-xs text-zinc-500">
          Uses publicly accessible website info and your pasted Job Description. Never scrapes private LinkedIn data or fabricates recruiter history.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Company Name *</label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. TCS, Infosys, Accenture, or Startup"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Job Role *</label>
              <input
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Company Website URL</label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">HR LinkedIn URL (Optional)</label>
              <input
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="Private profiles won't be scraped"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Job Description</label>
            <textarea
              rows={4}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the full Job Description here for tailored technical and HR questions..."
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">
              Public Recruiter / Role Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={recruiterNotes}
              onChange={(e) => setRecruiterNotes(e.target.value)}
              placeholder="Paste any public details shared by the recruiter..."
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>

          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {loading ? 'Preparing Dossier...' : 'Generate Company Prep Pack'}
          </button>
        </form>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-3">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Saved Company Preps
          </h2>
          {companyPreps.length === 0 ? (
            <p className="text-xs text-zinc-500">Generated company dossiers will be saved here.</p>
          ) : (
            companyPreps.map((p) => (
              <button
                key={p.id}
                onClick={() => setOutput({ markdown: p.summary, sources: [], linkedinNotice: null })}
                className="w-full text-left pb-3 border-b border-zinc-200 dark:border-zinc-800 last:border-0 text-xs hover:text-amber-500"
              >
                <p className="font-medium text-zinc-900 dark:text-zinc-100">{p.companyName}</p>
                <p className="text-zinc-500 truncate">{p.role}</p>
              </button>
            ))
          )}
        </div>
      </div>

      {output && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 md:p-8 space-y-4">
          {output.linkedinNotice && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
              {output.linkedinNotice}
            </div>
          )}
          <div className="whitespace-pre-wrap text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
            {output.markdown}
          </div>
          {output.sources.length > 0 && (
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
              <p className="text-xs font-medium text-zinc-500">Public Sources Referenced</p>
              <div className="flex flex-wrap gap-3">
                {output.sources.map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    {s.title || s.url}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
