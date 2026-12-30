export type ViewId =
  | 'dashboard'
  | 'academy'
  | 'coding'
  | 'interview-bank'
  | 'mock-interview'
  | 'resume'
  | 'company-prep'
  | 'english'
  | 'planner'
  | 'progress'
  | 'notes'
  | 'settings';

export type CodeLanguage = 'java' | 'javascript' | 'python' | 'sql' | 'mongodb';

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  education?: string;
  targetRole?: string;
  englishLevel?: 'Beginner' | 'Intermediate' | 'Confident';
  theme: 'dark' | 'light';
  dailyTargetMinutes: number;
  streakCount: number;
  totalStudyMinutes: number;
  lastActiveDate?: string;
}

export interface TopicProgressRecord {
  topicId: string;
  subjectId: string;
  completed: boolean;
  quizScore?: number;
  completedAt?: string;
}

export interface CodingSubmissionRecord {
  id: string;
  questionId: string;
  questionTitle: string;
  language: CodeLanguage;
  code: string;
  status: 'solved' | 'attempted' | 'error';
  outputSummary?: string;
  aiScore?: number;
  createdAt?: string;
}

export interface InterviewProgressRecord {
  questionId: string;
  category: string;
  learned: boolean;
  bookmarked: boolean;
}

export interface MockInterviewRecord {
  id: string;
  mode: string;
  overallScore: number;
  technicalScore: number;
  communicationScore: number;
  questionCount: number;
  strongTopics?: string[];
  weakTopics?: string[];
  summary: string;
  improvementPlan?: string;
  createdAt?: string;
}

export interface ResumeAnalysisRecord {
  id: string;
  fileName: string;
  targetRole?: string;
  atsEstimateScore: number;
  summary: string;
  missingKeywords?: string[];
  suggestions?: string[];
  createdAt?: string;
}

export interface StudyNoteRecord {
  id: string;
  title: string;
  subject: string;
  content: string;
  codeSnippet?: string;
  isRevision: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlannerTaskRecord {
  id: string;
  title: string;
  category: string;
  goalType: 'daily' | 'weekly' | 'monthly';
  dueDate: string;
  durationMinutes: number;
  completed: boolean;
  createdAt?: string;
}

export interface CompanyPrepRecord {
  id: string;
  companyName: string;
  role: string;
  websiteUrl?: string;
  summary: string;
  requiredSkills?: string[];
  createdAt?: string;
}

export interface TopicLessonContent {
  definition: string;
  whyUsed: string;
  howItWorks: string;
  whereUsedInProjects: string;
  gujaratiExplanation: string;
  simpleEnglishExplanation: string;
  syntax: string;
  codeExample: string;
  expectedOutput: string;
  lineByLineExplanation: Array<{ line: string; explanation: string }>;
  realLifeExample: string;
  commonMistakes: string[];
  interviewQuestions: Array<{ question: string; answerEn: string; explanationGu: string }>;
  revisionNotes: string[];
  practiceTask: string;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanationGu: string;
  }>;
}

export interface CurriculumTopic {
  id: string;
  subjectId: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  summary: string;
  preloaded?: TopicLessonContent;
}

export interface CurriculumSubject {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  topics: CurriculumTopic[];
}

export interface DryRunRow {
  step: number;
  action: string;
  variables: string;
  explanationGu: string;
}

export interface CodingQuestion {
  id: string;
  title: string;
  category: 'Java' | 'Spring Boot' | 'Microservices' | 'SQL' | 'MongoDB' | 'JavaScript' | 'Python';
  subCategory: string;
  language: CodeLanguage;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  problemStatement: string;
  sampleInput: string;
  expectedOutput: string;
  starterCode: string;
  solutionCode: string;
  explanationGu: string;
  explanationEn: string;
  dryRun: DryRunRow[];
  commonMistakes: string[];
  relatedInterviewQuestions: string[];
}

export interface InterviewQuestion {
  id: string;
  category: string;
  difficulty: 'Basic' | 'Intermediate' | 'Advanced';
  frequentFresher: boolean;
  question: string;
  answerEn: string;
  explanationGu: string;
  realWorldExample: string;
  keywords: string[];
  followUpQuestions: string[];
}

export interface RuntimeStatus {
  ok: boolean;
  geminiConfigured: boolean;
  runtimes: {
    java: boolean;
    python: boolean;
    javascript: boolean;
    sql: boolean;
    mongodbSandbox: boolean;
  };
}

export interface CodeRunResponse {
  ok: boolean;
  language: string;
  runtimeAvailable: boolean;
  executionMode: 'native-sandbox' | 'in-memory-sqlite' | 'in-memory-mongodb-sandbox' | 'unavailable';
  stdout: string;
  stderr: string;
  executionTimeMs: number;
  tableData?: {
    columns: string[];
    rows: Array<Record<string, unknown>>;
    rowCount: number;
  };
  message?: string;
}

export interface CodeReviewResponse {
  isCorrect: boolean;
  scoreOutOf10: number;
  syntaxErrors: string[];
  logicalErrors: string[];
  incorrectLine?: string;
  whyWrongEn: string;
  whyWrongGu: string;
  howToFixEn?: string;
  correctedCode: string;
  correctedExplanationGu: string;
  expectedOutput: string;
  optimizations?: string[];
  dryRunSteps: DryRunRow[];
}
