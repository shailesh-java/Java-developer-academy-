import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import type { StudyNoteRecord } from '../types';

const SUBJECTS = [
  'Core Java',
  'Advanced Java',
  'Spring Framework',
  'Spring Boot',
  'Microservices',
  'MongoDB',
  'SQL',
  'Interview Notes',
];

export function NotesView() {
  const { notes, addNote, editNote, removeNote } = useAcademy();

  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [onlyRevision, setOnlyRevision] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [content, setContent] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [isRevision, setIsRevision] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (subjectFilter !== 'All' && n.subject !== subjectFilter) return false;
      if (onlyRevision && !n.isRevision) return false;
      if (q) {
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          (n.codeSnippet || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [notes, query, subjectFilter, onlyRevision]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSubject(SUBJECTS[0]);
    setContent('');
    setCodeSnippet('');
    setIsRevision(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingId) {
      await editNote(editingId, { title, subject, content, codeSnippet, isRevision });
    } else {
      await addNote({ title, subject, content, codeSnippet, isRevision });
    }
    resetForm();
  };

  const startEdit = (n: StudyNoteRecord) => {
    setEditingId(n.id);
    setTitle(n.title);
    setSubject(n.subject);
    setContent(n.content);
    setCodeSnippet(n.codeSnippet || '');
    setIsRevision(n.isRevision);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          My Notes &amp; Code Bookmarks
        </h1>
        <p className="text-xs text-zinc-500">
          Organize personal study notes, save code examples, and build revision lists
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Editor */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5 space-y-4 lg:sticky lg:top-20"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {editingId ? 'Edit Note' : 'New Study Note'}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-zinc-500 hover:underline">
                Cancel
              </button>
            )}
          </div>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title (e.g. HashMap vs Hashtable)"
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
          />
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
          >
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </select>
          <textarea
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write clear revision notes in English..."
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
          />
          <textarea
            rows={4}
            value={codeSnippet}
            onChange={(e) => setCodeSnippet(e.target.value)}
            placeholder="Optional bookmarked code snippet..."
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
          />
          <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer">
            <input
              type="checkbox"
              checked={isRevision}
              onChange={(e) => setIsRevision(e.target.checked)}
              className="rounded border-zinc-400"
            />
            Add to Revision List
          </label>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'Update Note' : 'Save Note'}
          </button>
        </form>

        {/* List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-4 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes..."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] pl-9 pr-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
            >
              <option value="All">All Subjects</option>
              {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button
              onClick={() => setOnlyRevision((v) => !v)}
              className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                onlyRevision
                  ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Revision List
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-10 text-center text-sm text-zinc-500">
              No saved notes yet. Create one on the left or click &ldquo;Save Note&rdquo; inside any Learning Academy lesson.
            </div>
          ) : (
            filtered.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-zinc-500">
                      {n.subject}
                      {n.isRevision ? ' · Revision Item' : ''}
                    </p>
                    <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                      {n.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => editNote(n.id, { isRevision: !n.isRevision })}
                      className={`p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                        n.isRevision ? 'text-amber-500' : 'text-zinc-400'
                      }`}
                      title="Toggle revision list"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => startEdit(n)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      title="Edit note"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removeNote(n.id)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      title="Delete note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                  {n.content}
                </p>
                {n.codeSnippet && (
                  <pre className="rounded-lg bg-zinc-950 text-zinc-100 p-3 text-xs font-mono overflow-x-auto">
                    <code>{n.codeSnippet}</code>
                  </pre>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
