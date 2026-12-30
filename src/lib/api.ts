import type { CodeLanguage, CodeReviewResponse, CodeRunResponse, RuntimeStatus, TopicLessonContent } from '../types';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({ error: `Server returned HTTP ${response.status}` }));
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export async function fetchHealth(): Promise<RuntimeStatus> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('Could not reach backend server.');
  return res.json();
}

export function runCodeApi(language: CodeLanguage, code: string, stdin = ''): Promise<CodeRunResponse> {
  return postJson<CodeRunResponse>('/api/code/run', { language, code, stdin });
}

export function askDoubtApi(payload: {
  question: string;
  code?: string;
  errorLog?: string;
  subject?: string;
}): Promise<{
  title: string;
  gujaratiExplanation: string;
  englishSummary: string;
  realLifeExample: string;
  stepByStepGuide: string[];
  correctedOrSampleCode?: string;
  commonMistake?: string;
  interviewTip?: string;
}> {
  return postJson('/api/ai/doubt', payload);
}

export function reviewCodeApi(payload: {
  language: CodeLanguage;
  questionTitle?: string;
  problemStatement?: string;
  code: string;
  customInput?: string;
  expectedOutput?: string;
}): Promise<CodeReviewResponse> {
  return postJson('/api/ai/code-review', payload);
}

export function generateTopicLessonApi(payload: {
  subject: string;
  topic: string;
  level: string;
}): Promise<TopicLessonContent> {
  return postJson('/api/ai/topic-lesson', payload);
}

export interface MockInterviewStartResponse {
  greeting: string;
  nextQuestion: string;
  topic: string;
  difficulty: string;
}

export interface MockInterviewEvalResponse {
  verdict: 'Correct' | 'Partially Correct' | 'Incorrect';
  scoreOutOf10: number;
  technicalScore: number;
  communicationScore: number;
  whatsMissing: string;
  whatsWrong: string;
  grammarAndClarityNote: string;
  correctAnswerEn: string;
  gujaratiExplanation: string;
  betterInterviewAnswer: string;
  speechIndicatorNote?: string;
  nextQuestion: string;
  nextTopic: string;
}

export function mockInterviewTurnApi(payload: {
  mode: string;
  context?: string;
  history: Array<{ question: string; answer: string; score?: number }>;
  currentQuestion?: string;
  userAnswer?: string;
  speechMetrics?: { wordCount?: number; fillerCount?: number; durationSeconds?: number };
  isStart?: boolean;
}): Promise<MockInterviewStartResponse & Partial<MockInterviewEvalResponse>> {
  return postJson('/api/ai/mock-interview/turn', payload);
}

export interface MockInterviewReportResponse {
  overallScore: number;
  technicalScore: number;
  communicationScore: number;
  strongTopics: string[];
  weakTopics: string[];
  incorrectQuestions?: string[];
  summaryEn: string;
  summaryGu: string;
  improvementPlan: string;
  recommendedNextMock: string;
}

export function mockInterviewSummaryApi(payload: {
  mode: string;
  turns: Array<{
    question: string;
    answer: string;
    verdict: string;
    scoreOutOf10: number;
    technicalScore: number;
    communicationScore: number;
    topic?: string;
  }>;
}): Promise<MockInterviewReportResponse> {
  return postJson('/api/ai/mock-interview/summary', payload);
}

export interface SingleAnswerEvalResponse {
  verdict: 'Strong Answer' | 'Partially Correct' | 'Needs Improvement';
  scoreOutOf10: number;
  whatYouGotRight: string;
  whatsMissing: string;
  grammarAndClarityTip: string;
  betterInterviewAnswer: string;
  simpleExplanation: string;
  speechNote?: string;
}

export function evaluateInterviewAnswerApi(payload: {
  question: string;
  expectedAnswer?: string;
  userAnswer: string;
  category?: string;
  speechMetrics?: { wordCount?: number; fillerCount?: number; durationSeconds?: number };
}): Promise<SingleAnswerEvalResponse> {
  return postJson('/api/ai/interview-answer-eval', payload);
}

export interface ResumeAnalyzeResponse {
  fileName: string;
  targetRole: string;
  atsEstimateScore: number;
  skillsMatchScore: number;
  keywordMatchScore: number;
  formattingIssues: string[];
  missingSections: string[];
  experienceRelevance?: string;
  educationRelevance?: string;
  projectRelevance?: string;
  contactInfoIssues?: string[];
  shouldAdd: string[];
  shouldRemove: string[];
  shouldModify: string[];
  missingTechnicalSkills: string[];
  recommendedKeywords: string[];
  summaryEvaluation?: string;
  projectsEvaluation?: string;
  gujaratiOverview: string;
  improvedSummary: string;
  improvedBullets: string[];
  improvedSkillsSection?: string;
  fullImprovedDraft: string;
}

export async function analyzeResumeApi(formData: FormData): Promise<ResumeAnalyzeResponse> {
  const response = await fetch('/api/ai/resume/analyze', {
    method: 'POST',
    body: formData,
  });
  const data = await response.json().catch(() => ({ error: `Server returned HTTP ${response.status}` }));
  if (!response.ok) {
    throw new Error(data?.error || `Resume analysis failed (${response.status})`);
  }
  return data as ResumeAnalyzeResponse;
}

export function companyPrepApi(payload: {
  companyName: string;
  role: string;
  websiteUrl?: string;
  jobDescription?: string;
  linkedinUrl?: string;
  recruiterNotes?: string;
}): Promise<{
  markdown: string;
  sources: Array<{ url: string; title?: string }>;
  linkedinNotice: string | null;
}> {
  return postJson('/api/ai/company-prep', payload);
}

export interface EnglishTutorResponse {
  tutorReplyEn: string;
  tutorReplyGu: string;
  correctedSentence: string;
  betterProfessionalVersion: string;
  grammarTipGu: string;
  pronunciationTips?: string[];
  vocabulary: Array<{ word: string; meaningGu: string; example: string }>;
}

export function englishTutorApi(payload: {
  mode: 'Daily Conversation' | 'Java Interview Speaking' | 'HR Interview Speaking' | 'Grammar & Sentence Fix';
  history: Array<{ role: 'user' | 'tutor'; text: string }>;
  userMessage: string;
  speechMetrics?: { wordCount?: number; fillerCount?: number };
}): Promise<EnglishTutorResponse> {
  return postJson('/api/ai/english-tutor', payload);
}

export function recommendStudyApi(payload: {
  completedTopics: number;
  totalTopics: number;
  codingSolved: number;
  interviewLearned: number;
  mockCount: number;
  avgMockScore: number;
  weakTopics: string[];
  pendingSubjects: string[];
}): Promise<{
  headlineEn: string;
  adviceGu: string;
  nextSteps: string[];
  weeklyFocusPlan: Array<{ day: string; focus: string; duration: string }>;
}> {
  return postJson('/api/ai/recommend-study', payload);
}
