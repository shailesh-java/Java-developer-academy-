import { useState } from 'react';
import { Download, Moon, Save, Sun } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';

export function SettingsView() {
  const { profile, saveProfileChanges, theme, toggleTheme, exportBackupJson, runtimeStatus, user } = useAcademy();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [education, setEducation] = useState(profile.education || 'BCA Graduate (Fresher)');
  const [targetRole, setTargetRole] = useState(profile.targetRole || 'Java Backend Developer');
  const [englishLevel, setEnglishLevel] = useState(profile.englishLevel || 'Beginner');
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState(profile.dailyTargetMinutes || 90);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfileChanges({
        displayName,
        education,
        targetRole,
        englishLevel: englishLevel as 'Beginner' | 'Intermediate' | 'Confident',
        dailyTargetMinutes,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          Settings &amp; Backup
        </h1>
        <p className="text-xs text-zinc-500">
          Customize your profile, theme, daily targets, and export your personal study records
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-4"
      >
        <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Learner Profile
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Display Name</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Education</label>
            <input
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Target Role</label>
            <input
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">English Level</label>
            <select
              value={englishLevel}
              onChange={(e) => setEnglishLevel(e.target.value as 'Beginner' | 'Intermediate' | 'Confident')}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Confident">Confident</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Daily Study Target (minutes)</label>
            <input
              type="number"
              min={15}
              max={720}
              value={dailyTargetMinutes}
              onChange={(e) => setDailyTargetMinutes(Number(e.target.value) || 90)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#181a20] px-3 py-2 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-4">
        <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Appearance &amp; Data Export
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            Switch to {theme === 'dark' ? 'Light' : 'Dark'} Theme
          </button>
          <button
            onClick={exportBackupJson}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <Download className="w-4 h-4" />
            Export JSON Backup
          </button>
        </div>
        <p className="text-xs text-zinc-500">
          Account sync: {user ? `Signed in as ${user.email}` : 'Not signed in (using local session memory)'}
        </p>
      </div>

      {runtimeStatus && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161a] p-6 space-y-3">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Execution &amp; Service Availability
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <p className="text-zinc-500">Gemini AI Mentor</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {runtimeStatus.geminiConfigured ? 'Configured (server-side)' : 'Missing GEMINI_API_KEY'}
              </p>
            </div>
            <div>
              <p className="text-zinc-500">Java JDK (javac)</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {runtimeStatus.runtimes.java ? 'Installed' : 'Not installed (use AI Dry Run)'}
              </p>
            </div>
            <div>
              <p className="text-zinc-500">JavaScript Sandbox</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">Available</p>
            </div>
            <div>
              <p className="text-zinc-500">Python 3 Sandbox</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {runtimeStatus.runtimes.python ? 'Available' : 'Unavailable'}
              </p>
            </div>
            <div>
              <p className="text-zinc-500">SQL (In-Memory SQLite)</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {runtimeStatus.runtimes.sql ? 'Available' : 'Unavailable'}
              </p>
            </div>
            <div>
              <p className="text-zinc-500">MongoDB Practice Sandbox</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">In-Memory Only</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
