import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import type {
  CodeLanguage,
  CodingSubmissionRecord,
  CompanyPrepRecord,
  InterviewProgressRecord,
  MockInterviewRecord,
  PlannerTaskRecord,
  ResumeAnalysisRecord,
  StudyNoteRecord,
  TopicProgressRecord,
  UserProfile,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

function formatTs(val: unknown): string | undefined {
  if (!val) return undefined;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return undefined;
}

function clampStr(value: string | undefined, maxLen: number): string {
  return (value ?? '').slice(0, maxLen);
}

function clampInt(value: number, min: number, max: number): number {
  const n = Math.round(Number.isFinite(value) ? value : min);
  return Math.max(min, Math.min(max, n));
}

function clampList(items: string[] | undefined, maxCount: number, maxItemLen = 280): string[] {
  return (items ?? []).slice(0, maxCount).map((item) => String(item).slice(0, maxItemLen));
}

export async function loadOrCreateProfile(
  uid: string,
  defaults: { displayName: string; email?: string }
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      return {
        uid,
        displayName: String(d.displayName || defaults.displayName),
        email: d.email ? String(d.email) : undefined,
        education: d.education ? String(d.education) : 'BCA Graduate (Fresher)',
        targetRole: d.targetRole ? String(d.targetRole) : 'Java Backend Developer',
        englishLevel: (d.englishLevel as UserProfile['englishLevel']) || 'Beginner',
        theme: d.theme === 'light' ? 'light' : 'dark',
        dailyTargetMinutes: typeof d.dailyTargetMinutes === 'number' ? d.dailyTargetMinutes : 90,
        streakCount: typeof d.streakCount === 'number' ? d.streakCount : 0,
        totalStudyMinutes: typeof d.totalStudyMinutes === 'number' ? d.totalStudyMinutes : 0,
        lastActiveDate: d.lastActiveDate ? String(d.lastActiveDate) : undefined,
      };
    }

    const today = new Date().toISOString().slice(0, 10);
    const payload = {
      uid,
      displayName: clampStr(defaults.displayName || 'Java Learner', 120),
      ...(defaults.email ? { email: clampStr(defaults.email, 200) } : {}),
      education: 'BCA Graduate (Fresher)',
      targetRole: 'Java Backend Developer',
      englishLevel: 'Beginner' as const,
      theme: 'dark' as const,
      dailyTargetMinutes: 90,
      streakCount: 0,
      totalStudyMinutes: 0,
      lastActiveDate: today,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      uid,
      displayName: payload.displayName,
      email: payload.email,
      education: payload.education,
      targetRole: payload.targetRole,
      englishLevel: payload.englishLevel,
      theme: payload.theme,
      dailyTargetMinutes: payload.dailyTargetMinutes,
      streakCount: 0,
      totalStudyMinutes: 0,
      lastActiveDate: today,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'education'
      | 'targetRole'
      | 'englishLevel'
      | 'theme'
      | 'dailyTargetMinutes'
      | 'streakCount'
      | 'totalStudyMinutes'
      | 'lastActiveDate'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const safe: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.displayName !== undefined) safe.displayName = clampStr(updates.displayName, 120) || 'Java Learner';
  if (updates.education !== undefined) safe.education = clampStr(updates.education, 120);
  if (updates.targetRole !== undefined) safe.targetRole = clampStr(updates.targetRole, 120);
  if (updates.englishLevel !== undefined) safe.englishLevel = updates.englishLevel;
  if (updates.theme !== undefined) safe.theme = updates.theme;
  if (updates.dailyTargetMinutes !== undefined) safe.dailyTargetMinutes = clampInt(updates.dailyTargetMinutes, 15, 720);
  if (updates.streakCount !== undefined) safe.streakCount = clampInt(updates.streakCount, 0, 3650);
  if (updates.totalStudyMinutes !== undefined) safe.totalStudyMinutes = clampInt(updates.totalStudyMinutes, 0, 1000000);
  if (updates.lastActiveDate !== undefined) safe.lastActiveDate = clampStr(updates.lastActiveDate, 20);
  try {
    await updateDoc(ref, safe);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface HydratedUserData {
  topicProgress: Record<string, TopicProgressRecord>;
  interviewProgress: Record<string, InterviewProgressRecord>;
  codingSubmissions: CodingSubmissionRecord[];
  mockInterviews: MockInterviewRecord[];
  resumeAnalyses: ResumeAnalysisRecord[];
  notes: StudyNoteRecord[];
  plannerTasks: PlannerTaskRecord[];
  companyPreps: CompanyPrepRecord[];
}

export async function loadAllUserData(uid: string): Promise<HydratedUserData> {
  const base = `users/${uid}`;
  const topicProgress: Record<string, TopicProgressRecord> = {};
  const interviewProgress: Record<string, InterviewProgressRecord> = {};
  const codingSubmissions: CodingSubmissionRecord[] = [];
  const mockInterviews: MockInterviewRecord[] = [];
  const resumeAnalyses: ResumeAnalysisRecord[] = [];
  const notes: StudyNoteRecord[] = [];
  const plannerTasks: PlannerTaskRecord[] = [];
  const companyPreps: CompanyPrepRecord[] = [];

  try {
    const [tpSnap, ipSnap, csSnap, miSnap, raSnap, nSnap, ptSnap, cpSnap] = await Promise.all([
      getDocs(query(collection(db, base, 'topicProgress'), limit(300))),
      getDocs(query(collection(db, base, 'interviewProgress'), limit(300))),
      getDocs(query(collection(db, base, 'codingSubmissions'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, base, 'mockInterviews'), orderBy('createdAt', 'desc'), limit(30))),
      getDocs(query(collection(db, base, 'resumeAnalyses'), orderBy('createdAt', 'desc'), limit(20))),
      getDocs(query(collection(db, base, 'notes'), orderBy('updatedAt', 'desc'), limit(100))),
      getDocs(query(collection(db, base, 'plannerTasks'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, base, 'companyPreps'), orderBy('createdAt', 'desc'), limit(30))),
    ]);

    tpSnap.forEach((docSnap) => {
      const d = docSnap.data();
      topicProgress[docSnap.id] = {
        topicId: docSnap.id,
        subjectId: String(d.subjectId || ''),
        completed: Boolean(d.completed),
        quizScore: typeof d.quizScore === 'number' ? d.quizScore : undefined,
        completedAt: d.completedAt ? String(d.completedAt) : undefined,
      };
    });

    ipSnap.forEach((docSnap) => {
      const d = docSnap.data();
      interviewProgress[docSnap.id] = {
        questionId: docSnap.id,
        category: String(d.category || ''),
        learned: Boolean(d.learned),
        bookmarked: Boolean(d.bookmarked),
      };
    });

    csSnap.forEach((docSnap) => {
      const d = docSnap.data();
      codingSubmissions.push({
        id: docSnap.id,
        questionId: String(d.questionId || ''),
        questionTitle: String(d.questionTitle || ''),
        language: (d.language as CodeLanguage) || 'java',
        code: String(d.code || ''),
        status: (d.status as CodingSubmissionRecord['status']) || 'attempted',
        outputSummary: d.outputSummary ? String(d.outputSummary) : undefined,
        aiScore: typeof d.aiScore === 'number' ? d.aiScore : undefined,
        createdAt: formatTs(d.createdAt),
      });
    });

    miSnap.forEach((docSnap) => {
      const d = docSnap.data();
      mockInterviews.push({
        id: docSnap.id,
        mode: String(d.mode || ''),
        overallScore: Number(d.overallScore || 0),
        technicalScore: Number(d.technicalScore || 0),
        communicationScore: Number(d.communicationScore || 0),
        questionCount: Number(d.questionCount || 0),
        strongTopics: Array.isArray(d.strongTopics) ? d.strongTopics.map(String) : [],
        weakTopics: Array.isArray(d.weakTopics) ? d.weakTopics.map(String) : [],
        summary: String(d.summary || ''),
        improvementPlan: d.improvementPlan ? String(d.improvementPlan) : undefined,
        createdAt: formatTs(d.createdAt),
      });
    });

    raSnap.forEach((docSnap) => {
      const d = docSnap.data();
      resumeAnalyses.push({
        id: docSnap.id,
        fileName: String(d.fileName || ''),
        targetRole: d.targetRole ? String(d.targetRole) : undefined,
        atsEstimateScore: Number(d.atsEstimateScore || 0),
        summary: String(d.summary || ''),
        missingKeywords: Array.isArray(d.missingKeywords) ? d.missingKeywords.map(String) : [],
        suggestions: Array.isArray(d.suggestions) ? d.suggestions.map(String) : [],
        createdAt: formatTs(d.createdAt),
      });
    });

    nSnap.forEach((docSnap) => {
      const d = docSnap.data();
      notes.push({
        id: docSnap.id,
        title: String(d.title || ''),
        subject: String(d.subject || 'Core Java'),
        content: String(d.content || ''),
        codeSnippet: d.codeSnippet ? String(d.codeSnippet) : undefined,
        isRevision: Boolean(d.isRevision),
        createdAt: formatTs(d.createdAt),
        updatedAt: formatTs(d.updatedAt),
      });
    });

    ptSnap.forEach((docSnap) => {
      const d = docSnap.data();
      plannerTasks.push({
        id: docSnap.id,
        title: String(d.title || ''),
        category: String(d.category || 'Core Java'),
        goalType: (d.goalType as PlannerTaskRecord['goalType']) || 'daily',
        dueDate: String(d.dueDate || new Date().toISOString().slice(0, 10)),
        durationMinutes: Number(d.durationMinutes || 30),
        completed: Boolean(d.completed),
        createdAt: formatTs(d.createdAt),
      });
    });

    cpSnap.forEach((docSnap) => {
      const d = docSnap.data();
      companyPreps.push({
        id: docSnap.id,
        companyName: String(d.companyName || ''),
        role: String(d.role || ''),
        websiteUrl: d.websiteUrl ? String(d.websiteUrl) : undefined,
        summary: String(d.summary || ''),
        requiredSkills: Array.isArray(d.requiredSkills) ? d.requiredSkills.map(String) : [],
        createdAt: formatTs(d.createdAt),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, base);
  }

  return {
    topicProgress,
    interviewProgress,
    codingSubmissions,
    mockInterviews,
    resumeAnalyses,
    notes,
    plannerTasks,
    companyPreps,
  };
}

export async function saveTopicProgress(uid: string, record: TopicProgressRecord): Promise<void> {
  const path = `users/${uid}/topicProgress/${record.topicId}`;
  const ref = doc(db, 'users', uid, 'topicProgress', record.topicId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const updates: Record<string, unknown> = {
        completed: record.completed,
        updatedAt: serverTimestamp(),
      };
      if (record.quizScore !== undefined) updates.quizScore = clampInt(record.quizScore, 0, 100);
      if (record.completedAt !== undefined) updates.completedAt = clampStr(record.completedAt, 40);
      await updateDoc(ref, updates);
    } else {
      const payload: Record<string, unknown> = {
        userId: uid,
        topicId: record.topicId,
        subjectId: clampStr(record.subjectId, 64),
        completed: record.completed,
        updatedAt: serverTimestamp(),
      };
      if (record.quizScore !== undefined) payload.quizScore = clampInt(record.quizScore, 0, 100);
      if (record.completedAt !== undefined) payload.completedAt = clampStr(record.completedAt, 40);
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCodingSubmission(
  uid: string,
  sub: Omit<CodingSubmissionRecord, 'id' | 'createdAt'>
): Promise<CodingSubmissionRecord> {
  const path = `users/${uid}/codingSubmissions`;
  try {
    const payload: Record<string, unknown> = {
      userId: uid,
      questionId: clampStr(sub.questionId, 128) || 'custom',
      questionTitle: clampStr(sub.questionTitle, 200) || 'Practice',
      language: sub.language,
      code: clampStr(sub.code, 20000),
      status: sub.status,
      createdAt: serverTimestamp(),
    };
    if (sub.outputSummary !== undefined) payload.outputSummary = clampStr(sub.outputSummary, 2000);
    if (sub.aiScore !== undefined) payload.aiScore = clampInt(sub.aiScore, 0, 10);
    const created = await addDoc(collection(db, 'users', uid, 'codingSubmissions'), payload);
    return { ...sub, id: created.id, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveInterviewProgress(uid: string, record: InterviewProgressRecord): Promise<void> {
  const path = `users/${uid}/interviewProgress/${record.questionId}`;
  const ref = doc(db, 'users', uid, 'interviewProgress', record.questionId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        learned: record.learned,
        bookmarked: record.bookmarked,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        questionId: record.questionId,
        category: clampStr(record.category, 100),
        learned: record.learned,
        bookmarked: record.bookmarked,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMockInterview(
  uid: string,
  record: Omit<MockInterviewRecord, 'id' | 'createdAt'>
): Promise<MockInterviewRecord> {
  const path = `users/${uid}/mockInterviews`;
  try {
    const created = await addDoc(collection(db, 'users', uid, 'mockInterviews'), {
      userId: uid,
      mode: clampStr(record.mode, 100),
      overallScore: clampInt(record.overallScore, 0, 10),
      technicalScore: clampInt(record.technicalScore, 0, 10),
      communicationScore: clampInt(record.communicationScore, 0, 10),
      questionCount: clampInt(record.questionCount, 1, 50),
      strongTopics: clampList(record.strongTopics, 10),
      weakTopics: clampList(record.weakTopics, 10),
      summary: clampStr(record.summary, 3000) || 'Interview completed.',
      improvementPlan: clampStr(record.improvementPlan, 4000),
      createdAt: serverTimestamp(),
    });
    return { ...record, id: created.id, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveResumeAnalysis(
  uid: string,
  record: Omit<ResumeAnalysisRecord, 'id' | 'createdAt'>
): Promise<ResumeAnalysisRecord> {
  const path = `users/${uid}/resumeAnalyses`;
  try {
    const created = await addDoc(collection(db, 'users', uid, 'resumeAnalyses'), {
      userId: uid,
      fileName: clampStr(record.fileName, 200) || 'Resume',
      targetRole: clampStr(record.targetRole, 150),
      atsEstimateScore: clampInt(record.atsEstimateScore, 0, 100),
      summary: clampStr(record.summary, 3000) || 'Resume analyzed.',
      missingKeywords: clampList(record.missingKeywords, 25),
      suggestions: clampList(record.suggestions, 20),
      createdAt: serverTimestamp(),
    });
    return { ...record, id: created.id, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createNote(
  uid: string,
  note: Omit<StudyNoteRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<StudyNoteRecord> {
  const path = `users/${uid}/notes`;
  try {
    const payload: Record<string, unknown> = {
      userId: uid,
      title: clampStr(note.title, 200) || 'Untitled Note',
      subject: clampStr(note.subject, 80) || 'Core Java',
      content: clampStr(note.content, 15000),
      isRevision: Boolean(note.isRevision),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (note.codeSnippet) payload.codeSnippet = clampStr(note.codeSnippet, 10000);
    const created = await addDoc(collection(db, 'users', uid, 'notes'), payload);
    const nowIso = new Date().toISOString();
    return { ...note, id: created.id, createdAt: nowIso, updatedAt: nowIso };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNote(
  uid: string,
  noteId: string,
  note: Partial<Pick<StudyNoteRecord, 'title' | 'subject' | 'content' | 'codeSnippet' | 'isRevision'>>
): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (note.title !== undefined) updates.title = clampStr(note.title, 200) || 'Untitled Note';
    if (note.subject !== undefined) updates.subject = clampStr(note.subject, 80) || 'Core Java';
    if (note.content !== undefined) updates.content = clampStr(note.content, 15000);
    if (note.codeSnippet !== undefined) updates.codeSnippet = clampStr(note.codeSnippet, 10000);
    if (note.isRevision !== undefined) updates.isRevision = Boolean(note.isRevision);
    await updateDoc(doc(db, 'users', uid, 'notes', noteId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNote(uid: string, noteId: string): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createPlannerTask(
  uid: string,
  task: Omit<PlannerTaskRecord, 'id' | 'createdAt'>
): Promise<PlannerTaskRecord> {
  const path = `users/${uid}/plannerTasks`;
  try {
    const created = await addDoc(collection(db, 'users', uid, 'plannerTasks'), {
      userId: uid,
      title: clampStr(task.title, 220) || 'Study Task',
      category: clampStr(task.category, 80) || 'Core Java',
      goalType: task.goalType,
      dueDate: clampStr(task.dueDate, 20),
      durationMinutes: clampInt(task.durationMinutes, 5, 600),
      completed: Boolean(task.completed),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...task, id: created.id, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePlannerTask(
  uid: string,
  taskId: string,
  updates: Partial<Pick<PlannerTaskRecord, 'title' | 'category' | 'goalType' | 'dueDate' | 'durationMinutes' | 'completed'>>
): Promise<void> {
  const path = `users/${uid}/plannerTasks/${taskId}`;
  try {
    const safe: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.title !== undefined) safe.title = clampStr(updates.title, 220);
    if (updates.category !== undefined) safe.category = clampStr(updates.category, 80);
    if (updates.goalType !== undefined) safe.goalType = updates.goalType;
    if (updates.dueDate !== undefined) safe.dueDate = clampStr(updates.dueDate, 20);
    if (updates.durationMinutes !== undefined) safe.durationMinutes = clampInt(updates.durationMinutes, 5, 600);
    if (updates.completed !== undefined) safe.completed = Boolean(updates.completed);
    await updateDoc(doc(db, 'users', uid, 'plannerTasks', taskId), safe);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePlannerTask(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/plannerTasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'plannerTasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCompanyPrep(
  uid: string,
  prep: Omit<CompanyPrepRecord, 'id' | 'createdAt'>
): Promise<CompanyPrepRecord> {
  const path = `users/${uid}/companyPreps`;
  try {
    const created = await addDoc(collection(db, 'users', uid, 'companyPreps'), {
      userId: uid,
      companyName: clampStr(prep.companyName, 150),
      role: clampStr(prep.role, 150),
      websiteUrl: clampStr(prep.websiteUrl, 400),
      summary: clampStr(prep.summary, 4000),
      requiredSkills: clampList(prep.requiredSkills, 25),
      createdAt: serverTimestamp(),
    });
    return { ...prep, id: created.id, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
