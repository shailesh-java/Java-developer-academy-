import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { fetchHealth } from '../lib/api';
import { auth, googleProvider, testFirestoreConnection } from '../lib/firebase';
import {
  createNote,
  createPlannerTask,
  deleteNote,
  deletePlannerTask,
  loadAllUserData,
  loadOrCreateProfile,
  saveCodingSubmission,
  saveCompanyPrep,
  saveInterviewProgress,
  saveMockInterview,
  saveResumeAnalysis,
  saveTopicProgress,
  updateNote,
  updatePlannerTask,
  updateUserProfile,
} from '../lib/storage';
import type {
  CodingSubmissionRecord,
  CompanyPrepRecord,
  InterviewProgressRecord,
  MockInterviewRecord,
  PlannerTaskRecord,
  ResumeAnalysisRecord,
  RuntimeStatus,
  StudyNoteRecord,
  TopicProgressRecord,
  UserProfile,
  ViewId,
} from '../types';

interface AcademyContextValue {
  activeView: ViewId;
  setActiveView: (view: ViewId) => void;
  selectedTopicId: string | null;
  openTopic: (topicId: string) => void;
  selectedCodingId: string | null;
  openCodingQuestion: (questionId: string) => void;
  doubtOpen: boolean;
  setDoubtOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;

  // Auth & Sync
  user: User | null;
  authReady: boolean;
  loadingData: boolean;
  syncError: string | null;
  toast: string | null;
  notify: (msg: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  runtimeStatus: RuntimeStatus | null;

  // User data (real, never pre-populated with fake progress)
  profile: UserProfile;
  topicProgress: Record<string, TopicProgressRecord>;
  interviewProgress: Record<string, InterviewProgressRecord>;
  codingSubmissions: CodingSubmissionRecord[];
  mockInterviews: MockInterviewRecord[];
  resumeAnalyses: ResumeAnalysisRecord[];
  notes: StudyNoteRecord[];
  plannerTasks: PlannerTaskRecord[];
  companyPreps: CompanyPrepRecord[];

  // Actions
  saveProfileChanges: (updates: Partial<UserProfile>) => Promise<void>;
  markTopicComplete: (topicId: string, subjectId: string, completed: boolean, quizScore?: number) => Promise<void>;
  recordCodingSubmission: (sub: Omit<CodingSubmissionRecord, 'id' | 'createdAt'>) => Promise<void>;
  toggleInterviewFlag: (questionId: string, category: string, field: 'learned' | 'bookmarked') => Promise<void>;
  recordMockInterview: (record: Omit<MockInterviewRecord, 'id' | 'createdAt'>) => Promise<void>;
  recordResumeAnalysis: (record: Omit<ResumeAnalysisRecord, 'id' | 'createdAt'>) => Promise<void>;
  addNote: (note: Omit<StudyNoteRecord, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  editNote: (id: string, updates: Partial<StudyNoteRecord>) => Promise<void>;
  removeNote: (id: string) => Promise<void>;
  addTask: (task: Omit<PlannerTaskRecord, 'id' | 'createdAt'>) => Promise<void>;
  editTask: (id: string, updates: Partial<PlannerTaskRecord>) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  recordCompanyPrep: (prep: Omit<CompanyPrepRecord, 'id' | 'createdAt'>) => Promise<void>;
  logStudyMinutes: (minutes: number) => Promise<void>;
  exportBackupJson: () => void;
}

const DEFAULT_PROFILE: UserProfile = {
  uid: '',
  displayName: 'Java Learner',
  education: 'BCA Graduate (Fresher)',
  targetRole: 'Java Backend Developer',
  englishLevel: 'Beginner',
  theme: 'dark',
  dailyTargetMinutes: 90,
  streakCount: 0,
  totalStudyMinutes: 0,
};

const AcademyContext = createContext<AcademyContextValue | null>(null);

export function AcademyProvider({ children }: { children: ReactNode }) {
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>('core-java-introduction-to-java');
  const [selectedCodingId, setSelectedCodingId] = useState<string | null>('java-reverse-string');
  const [doubtOpen, setDoubtOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'dark';
    return window.localStorage.getItem('academy-theme') === 'light' ? 'light' : 'dark';
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus | null>(null);

  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [topicProgress, setTopicProgress] = useState<Record<string, TopicProgressRecord>>({});
  const [interviewProgress, setInterviewProgress] = useState<Record<string, InterviewProgressRecord>>({});
  const [codingSubmissions, setCodingSubmissions] = useState<CodingSubmissionRecord[]>([]);
  const [mockInterviews, setMockInterviews] = useState<MockInterviewRecord[]>([]);
  const [resumeAnalyses, setResumeAnalyses] = useState<ResumeAnalysisRecord[]>([]);
  const [notes, setNotes] = useState<StudyNoteRecord[]>([]);
  const [plannerTasks, setPlannerTasks] = useState<PlannerTaskRecord[]>([]);
  const [companyPreps, setCompanyPreps] = useState<CompanyPrepRecord[]>([]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  // Sync Tailwind v4 class-based dark mode
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('academy-theme', theme);
  }, [theme]);

  // Global keyboard shortcut Cmd/Ctrl+K for search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Startup health + Firestore connectivity check
  useEffect(() => {
    fetchHealth()
      .then((status) => setRuntimeStatus(status))
      .catch(() => setRuntimeStatus(null));
    testFirestoreConnection();
  }, []);

  // Firebase Auth listener and data hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setSyncError(null);

      if (!nextUser) {
        setProfile(DEFAULT_PROFILE);
        setTopicProgress({});
        setInterviewProgress({});
        setCodingSubmissions([]);
        setMockInterviews([]);
        setResumeAnalyses([]);
        setNotes([]);
        setPlannerTasks([]);
        setCompanyPreps([]);
        return;
      }

      setLoadingData(true);
      try {
        const [loadedProfile, allData] = await Promise.all([
          loadOrCreateProfile(nextUser.uid, {
            displayName: nextUser.displayName || 'Java Learner',
            email: nextUser.email || undefined,
          }),
          loadAllUserData(nextUser.uid),
        ]);
        setProfile(loadedProfile);
        setTheme(loadedProfile.theme);
        setTopicProgress(allData.topicProgress);
        setInterviewProgress(allData.interviewProgress);
        setCodingSubmissions(allData.codingSubmissions);
        setMockInterviews(allData.mockInterviews);
        setResumeAnalyses(allData.resumeAnalyses);
        setNotes(allData.notes);
        setPlannerTasks(allData.plannerTasks);
        setCompanyPreps(allData.companyPreps);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to load synced data from Firestore.';
        setSyncError(msg);
      } finally {
        setLoadingData(false);
      }
    });
    return unsub;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in! Your progress is now synced to Firestore.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      notify(msg);
    }
  }, [notify]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    notify('Signed out safely.');
  }, [notify]);

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    setProfile((prev) => ({ ...prev, theme: next }));
    if (user) {
      updateUserProfile(user.uid, { theme: next }).catch((err) => {
        console.error('Theme sync error:', err);
      });
    }
  }, [theme, user]);

  const openTopic = useCallback((topicId: string) => {
    setSelectedTopicId(topicId);
    setActiveView('academy');
  }, []);

  const openCodingQuestion = useCallback((questionId: string) => {
    setSelectedCodingId(questionId);
    setActiveView('coding');
  }, []);

  const saveProfileChanges = useCallback(
    async (updates: Partial<UserProfile>) => {
      setProfile((prev) => ({ ...prev, ...updates }));
      if (!user) {
        notify('Updated locally. Sign in with Google to save permanently.');
        return;
      }
      await updateUserProfile(user.uid, updates);
      notify('Profile settings saved.');
    },
    [user, notify]
  );

  const markTopicComplete = useCallback(
    async (topicId: string, subjectId: string, completed: boolean, quizScore?: number) => {
      const record: TopicProgressRecord = {
        topicId,
        subjectId,
        completed,
        quizScore,
        completedAt: completed ? new Date().toISOString() : undefined,
      };
      setTopicProgress((prev) => ({ ...prev, [topicId]: record }));
      if (!user) {
        notify(completed ? 'Marked complete for this session. Sign in to save.' : 'Unmarked.');
        return;
      }
      await saveTopicProgress(user.uid, record);
      notify(completed ? 'Topic marked complete and saved!' : 'Topic marked pending.');
    },
    [user, notify]
  );

  const recordCodingSubmission = useCallback(
    async (sub: Omit<CodingSubmissionRecord, 'id' | 'createdAt'>) => {
      if (!user) {
        const local: CodingSubmissionRecord = {
          ...sub,
          id: `local-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        setCodingSubmissions((prev) => [local, ...prev].slice(0, 50));
        notify('Saved in session. Sign in with Google to keep history.');
        return;
      }
      const saved = await saveCodingSubmission(user.uid, sub);
      setCodingSubmissions((prev) => [saved, ...prev].slice(0, 50));
      notify('Submission saved to history.');
    },
    [user, notify]
  );

  const toggleInterviewFlag = useCallback(
    async (questionId: string, category: string, field: 'learned' | 'bookmarked') => {
      const current = interviewProgress[questionId] || {
        questionId,
        category,
        learned: false,
        bookmarked: false,
      };
      const updated: InterviewProgressRecord = {
        ...current,
        [field]: !current[field],
      };
      setInterviewProgress((prev) => ({ ...prev, [questionId]: updated }));
      if (!user) {
        notify('Updated for this session. Sign in to sync.');
        return;
      }
      await saveInterviewProgress(user.uid, updated);
    },
    [interviewProgress, user, notify]
  );

  const recordMockInterview = useCallback(
    async (record: Omit<MockInterviewRecord, 'id' | 'createdAt'>) => {
      if (!user) {
        setMockInterviews((prev) => [{ ...record, id: `local-${Date.now()}`, createdAt: new Date().toISOString() }, ...prev]);
        notify('Report shown locally. Sign in to save history.');
        return;
      }
      const saved = await saveMockInterview(user.uid, record);
      setMockInterviews((prev) => [saved, ...prev]);
      notify('Mock interview report saved!');
    },
    [user, notify]
  );

  const recordResumeAnalysis = useCallback(
    async (record: Omit<ResumeAnalysisRecord, 'id' | 'createdAt'>) => {
      if (!user) {
        setResumeAnalyses((prev) => [{ ...record, id: `local-${Date.now()}`, createdAt: new Date().toISOString() }, ...prev]);
        return;
      }
      const saved = await saveResumeAnalysis(user.uid, record);
      setResumeAnalyses((prev) => [saved, ...prev]);
    },
    [user]
  );

  const addNote = useCallback(
    async (note: Omit<StudyNoteRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (!user) {
        const now = new Date().toISOString();
        setNotes((prev) => [{ ...note, id: `local-${Date.now()}`, createdAt: now, updatedAt: now }, ...prev]);
        notify('Note saved in session. Sign in to persist permanently.');
        return;
      }
      const saved = await createNote(user.uid, note);
      setNotes((prev) => [saved, ...prev]);
      notify('Note saved to Firestore.');
    },
    [user, notify]
  );

  const editNote = useCallback(
    async (id: string, updates: Partial<StudyNoteRecord>) => {
      setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n)));
      if (!user || id.startsWith('local-')) return;
      await updateNote(user.uid, id, updates);
      notify('Note updated.');
    },
    [user, notify]
  );

  const removeNote = useCallback(
    async (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (!user || id.startsWith('local-')) return;
      await deleteNote(user.uid, id);
      notify('Note deleted.');
    },
    [user, notify]
  );

  const addTask = useCallback(
    async (task: Omit<PlannerTaskRecord, 'id' | 'createdAt'>) => {
      if (!user) {
        setPlannerTasks((prev) => [{ ...task, id: `local-${Date.now()}`, createdAt: new Date().toISOString() }, ...prev]);
        notify('Task added for session. Sign in to save.');
        return;
      }
      const saved = await createPlannerTask(user.uid, task);
      setPlannerTasks((prev) => [saved, ...prev]);
      notify('Study task added.');
    },
    [user, notify]
  );

  const editTask = useCallback(
    async (id: string, updates: Partial<PlannerTaskRecord>) => {
      setPlannerTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
      if (!user || id.startsWith('local-')) return;
      await updatePlannerTask(user.uid, id, updates);
    },
    [user]
  );

  const removeTask = useCallback(
    async (id: string) => {
      setPlannerTasks((prev) => prev.filter((t) => t.id !== id));
      if (!user || id.startsWith('local-')) return;
      await deletePlannerTask(user.uid, id);
      notify('Task removed.');
    },
    [user, notify]
  );

  const recordCompanyPrep = useCallback(
    async (prep: Omit<CompanyPrepRecord, 'id' | 'createdAt'>) => {
      if (!user) {
        setCompanyPreps((prev) => [{ ...prep, id: `local-${Date.now()}`, createdAt: new Date().toISOString() }, ...prev]);
        return;
      }
      const saved = await saveCompanyPrep(user.uid, prep);
      setCompanyPreps((prev) => [saved, ...prev]);
      notify('Company prep saved!');
    },
    [user, notify]
  );

  const logStudyMinutes = useCallback(
    async (minutes: number) => {
      const today = new Date().toISOString().slice(0, 10);
      const last = profile.lastActiveDate;
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const nextStreak = last === today ? profile.streakCount : last === yesterday ? profile.streakCount + 1 : 1;
      const nextMinutes = profile.totalStudyMinutes + minutes;
      setProfile((prev) => ({
        ...prev,
        totalStudyMinutes: nextMinutes,
        streakCount: nextStreak,
        lastActiveDate: today,
      }));
      if (user) {
        await updateUserProfile(user.uid, {
          totalStudyMinutes: nextMinutes,
          streakCount: nextStreak,
          lastActiveDate: today,
        });
        notify(`Logged ${minutes} study minutes! Streak: ${nextStreak} day(s).`);
      } else {
        notify(`Logged ${minutes} min for this session. Sign in to keep streaks.`);
      }
    },
    [profile, user, notify]
  );

  const exportBackupJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      topicProgress,
      interviewProgress,
      codingSubmissions,
      mockInterviews,
      resumeAnalyses,
      notes,
      plannerTasks,
      companyPreps,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `java-academy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup JSON downloaded.');
  }, [
    profile,
    topicProgress,
    interviewProgress,
    codingSubmissions,
    mockInterviews,
    resumeAnalyses,
    notes,
    plannerTasks,
    companyPreps,
    notify,
  ]);

  return (
    <AcademyContext.Provider
      value={{
        activeView,
        setActiveView,
        selectedTopicId,
        openTopic,
        selectedCodingId,
        openCodingQuestion,
        doubtOpen,
        setDoubtOpen,
        searchOpen,
        setSearchOpen,
        theme,
        toggleTheme,
        user,
        authReady,
        loadingData,
        syncError,
        toast,
        notify,
        signInWithGoogle,
        signOutUser,
        runtimeStatus,
        profile,
        topicProgress,
        interviewProgress,
        codingSubmissions,
        mockInterviews,
        resumeAnalyses,
        notes,
        plannerTasks,
        companyPreps,
        saveProfileChanges,
        markTopicComplete,
        recordCodingSubmission,
        toggleInterviewFlag,
        recordMockInterview,
        recordResumeAnalysis,
        addNote,
        editNote,
        removeNote,
        addTask,
        editTask,
        removeTask,
        recordCompanyPrep,
        logStudyMinutes,
        exportBackupJson,
      }}
    >
      {children}
    </AcademyContext.Provider>
  );
}

export function useAcademy(): AcademyContextValue {
  const ctx = useContext(AcademyContext);
  if (!ctx) throw new Error('useAcademy must be used inside AcademyProvider');
  return ctx;
}
