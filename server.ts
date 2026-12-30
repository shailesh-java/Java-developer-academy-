import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import mammoth from 'mammoth';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { detectRuntimeCapabilities, executeCode } from './server/codeRunner.ts';
import {
  callGeminiJson,
  callGeminiText,
  formatGeminiError,
  isGeminiConfigured,
} from './server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

// Safe memory-based upload handler for PDF / DOCX resumes (max 5MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedMime = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
    ];
    if (allowedMime.includes(file.mimetype) || ['.pdf', '.docx', '.txt'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOCX, or TXT resume files are supported.'));
    }
  },
});

const MENTOR_BASE_STYLE = `
You are a patient, encouraging Senior Java Backend Architect mentoring a beginner BCA graduate fresher preparing for MNC Java Backend Developer interviews in India.
Always:
- Write ALL responses strictly in clear, VERY SIMPLE ENGLISH (like teaching a beginner with zero prior knowledge).
- Keep important technical terms accurate (e.g., Class, Object, JVM, REST API, Dependency Injection, JWT, Microservices).
- Provide interview answers in concise, professional, easy-to-speak English.
- Explain WHY, WHAT, HOW, and WHERE with real-life everyday examples (school, bank, tea stall, restaurant, post office).
- Never assume prior knowledge.
- Never fabricate fake company interview experiences or fake user achievements.
- Even if a JSON field name ends in "Gu", still write that field's value in simple, beginner-friendly English (step-by-step plain English explanation or analogy).
`;

function isSafePublicUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// Health & honest runtime capability check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    runtimes: detectRuntimeCapabilities(),
  });
});

// Honest Code Execution Endpoint
const codeRunSchema = z.object({
  language: z.enum(['java', 'javascript', 'python', 'sql', 'mongodb']),
  code: z.string().min(1).max(20000),
  stdin: z.string().max(4000).optional().default(''),
});

app.post('/api/code/run', async (req: Request, res: Response) => {
  const parsed = codeRunSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid code execution request.', details: parsed.error.flatten() });
    return;
  }
  try {
    const result = await executeCode(parsed.data.language, parsed.data.code, parsed.data.stdin);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Code execution failed.' });
  }
});

// 1. AI Doubt Solver (Gujarati + English Mentor)
const doubtSchema = z.object({
  question: z.string().min(2).max(4000),
  code: z.string().max(10000).optional().default(''),
  errorLog: z.string().max(4000).optional().default(''),
  subject: z.string().max(80).optional().default('Java Backend'),
});

app.post('/api/ai/doubt', async (req: Request, res: Response) => {
  const parsed = doubtSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid doubt or question.' });
    return;
  }
  try {
    const data = await callGeminiJson({
      systemInstruction: `${MENTOR_BASE_STYLE} Return clear structured JSON helping a beginner understand the doubt step-by-step in simple English.`,
      input: `Subject: ${parsed.data.subject}\nStudent Question: ${parsed.data.question}${
        parsed.data.code ? `\n\nCode Snippet:\n${parsed.data.code}` : ''
      }${parsed.data.errorLog ? `\n\nError Message:\n${parsed.data.errorLog}` : ''}`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          gujaratiExplanation: { type: 'string' },
          englishSummary: { type: 'string' },
          realLifeExample: { type: 'string' },
          stepByStepGuide: { type: 'array', items: { type: 'string' } },
          correctedOrSampleCode: { type: 'string' },
          commonMistake: { type: 'string' },
          interviewTip: { type: 'string' },
        },
        required: ['title', 'gujaratiExplanation', 'englishSummary', 'realLifeExample', 'stepByStepGuide'],
      },
    });
    res.json(data);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 2. AI Code Reviewer & Dry Run Generator
const codeReviewSchema = z.object({
  language: z.enum(['java', 'javascript', 'python', 'sql', 'mongodb']),
  questionTitle: z.string().max(200).optional().default('Practice Problem'),
  problemStatement: z.string().max(2000).optional().default(''),
  code: z.string().min(1).max(20000),
  customInput: z.string().max(2000).optional().default(''),
  expectedOutput: z.string().max(2000).optional().default(''),
});

app.post('/api/ai/code-review', async (req: Request, res: Response) => {
  const parsed = codeReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide code to review.' });
    return;
  }
  try {
    const data = await callGeminiJson({
      systemInstruction: `${MENTOR_BASE_STYLE}
Act as a strict but kind Java Backend Code Reviewer. Carefully check syntax errors, logical errors, edge cases, exact wrong line number, expected output, and provide a complete step-by-step dry run table.`,
      input: `Language: ${parsed.data.language}
Question: ${parsed.data.questionTitle}
Problem Statement: ${parsed.data.problemStatement || 'General practice'}
Sample/Custom Input: ${parsed.data.customInput || 'None'}
Expected Output (if known): ${parsed.data.expectedOutput || 'Determine from code'}

Code:
${parsed.data.code}`,
      thinkingLevel: 'medium',
      schema: {
        type: 'object',
        properties: {
          isCorrect: { type: 'boolean' },
          scoreOutOf10: { type: 'integer' },
          syntaxErrors: { type: 'array', items: { type: 'string' } },
          logicalErrors: { type: 'array', items: { type: 'string' } },
          incorrectLine: { type: 'string' },
          whyWrongEn: { type: 'string' },
          whyWrongGu: { type: 'string' },
          howToFixEn: { type: 'string' },
          correctedCode: { type: 'string' },
          correctedExplanationGu: { type: 'string' },
          expectedOutput: { type: 'string' },
          optimizations: { type: 'array', items: { type: 'string' } },
          dryRunSteps: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                step: { type: 'integer' },
                action: { type: 'string' },
                variables: { type: 'string' },
                explanationGu: { type: 'string' },
              },
              required: ['step', 'action', 'variables', 'explanationGu'],
            },
          },
        },
        required: [
          'isCorrect',
          'scoreOutOf10',
          'syntaxErrors',
          'logicalErrors',
          'whyWrongEn',
          'whyWrongGu',
          'correctedCode',
          'correctedExplanationGu',
          'expectedOutput',
          'dryRunSteps',
        ],
      },
    });
    res.json(data);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 3. Full 17-Part Learning Academy Topic Lesson Generator
const topicLessonSchema = z.object({
  subject: z.string().min(1).max(100),
  topic: z.string().min(1).max(150),
  level: z.string().max(40).optional().default('Beginner'),
});

app.post('/api/ai/topic-lesson', async (req: Request, res: Response) => {
  const parsed = topicLessonSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid topic request.' });
    return;
  }
  try {
    const data = await callGeminiJson({
      systemInstruction: `${MENTOR_BASE_STYLE}
Generate a complete, beginner-friendly 17-part lesson for a fresher preparing for Java Backend Developer MNC interviews in India. Keep code accurate and runnable.`,
      input: `Subject: ${parsed.data.subject}\nTopic: ${parsed.data.topic}\nDifficulty Level: ${parsed.data.level}`,
      thinkingLevel: 'medium',
      schema: {
        type: 'object',
        properties: {
          definition: { type: 'string' },
          whyUsed: { type: 'string' },
          howItWorks: { type: 'string' },
          whereUsedInProjects: { type: 'string' },
          gujaratiExplanation: { type: 'string' },
          simpleEnglishExplanation: { type: 'string' },
          syntax: { type: 'string' },
          codeExample: { type: 'string' },
          expectedOutput: { type: 'string' },
          lineByLineExplanation: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                line: { type: 'string' },
                explanation: { type: 'string' },
              },
              required: ['line', 'explanation'],
            },
          },
          realLifeExample: { type: 'string' },
          commonMistakes: { type: 'array', items: { type: 'string' } },
          interviewQuestions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                question: { type: 'string' },
                answerEn: { type: 'string' },
                explanationGu: { type: 'string' },
              },
              required: ['question', 'answerEn', 'explanationGu'],
            },
          },
          revisionNotes: { type: 'array', items: { type: 'string' } },
          practiceTask: { type: 'string' },
          quiz: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                question: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                correctIndex: { type: 'integer' },
                explanationGu: { type: 'string' },
              },
              required: ['question', 'options', 'correctIndex', 'explanationGu'],
            },
          },
        },
        required: [
          'definition',
          'whyUsed',
          'howItWorks',
          'whereUsedInProjects',
          'gujaratiExplanation',
          'simpleEnglishExplanation',
          'syntax',
          'codeExample',
          'expectedOutput',
          'lineByLineExplanation',
          'realLifeExample',
          'commonMistakes',
          'interviewQuestions',
          'revisionNotes',
          'practiceTask',
          'quiz',
        ],
      },
    });
    res.json(data);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 4. AI Mock Interview — Turn Evaluation & Next Question
const mockTurnSchema = z.object({
  mode: z.string().min(1).max(120),
  context: z.string().max(1500).optional().default(''),
  history: z
    .array(
      z.object({
        question: z.string().max(1000),
        answer: z.string().max(4000),
        score: z.number().min(0).max(10).optional(),
      })
    )
    .max(20),
  currentQuestion: z.string().max(1000).optional().default(''),
  userAnswer: z.string().max(4000).optional().default(''),
  speechMetrics: z
    .object({
      wordCount: z.number().optional(),
      fillerCount: z.number().optional(),
      durationSeconds: z.number().optional(),
    })
    .optional(),
  isStart: z.boolean().optional().default(false),
});

app.post('/api/ai/mock-interview/turn', async (req: Request, res: Response) => {
  const parsed = mockTurnSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid interview request.' });
    return;
  }
  try {
    if (parsed.data.isStart) {
      const startData = await callGeminiJson({
        systemInstruction: `${MENTOR_BASE_STYLE}
You are now conducting a realistic, polite MNC fresher ${parsed.data.mode}.
Greet the candidate warmly and ask ONLY the first interview question. Do NOT reveal the answer or hints.`,
        input: `Interview Mode: ${parsed.data.mode}\nExtra context: ${parsed.data.context || 'Fresher BCA graduate applying for Java Backend Developer role in India.'}`,
        thinkingLevel: 'low',
        schema: {
          type: 'object',
          properties: {
            greeting: { type: 'string' },
            nextQuestion: { type: 'string' },
            topic: { type: 'string' },
            difficulty: { type: 'string' },
          },
          required: ['greeting', 'nextQuestion', 'topic', 'difficulty'],
        },
      });
      res.json(startData);
      return;
    }

    const evalData = await callGeminiJson({
      systemInstruction: `${MENTOR_BASE_STYLE}
You are conducting a realistic ${parsed.data.mode} for a Java Backend fresher.
Evaluate the candidate's answer strictly and fairly. Note:
- Do NOT pretend to measure true human confidence; if speech metrics are given, only mention observable indicators (e.g., speaking pace, filler words, completeness).
- Show what is right, wrong, and missing.
- Provide the correct answer in simple professional English AND a beginner-friendly plain-English explanation (inside gujaratiExplanation).
- Then ask ONE natural follow-up or next question WITHOUT giving away its answer.`,
      input: `Mode: ${parsed.data.mode}
Previous Q&A count: ${parsed.data.history.length}
Previous History: ${JSON.stringify(parsed.data.history.slice(-6))}
Current Question: ${parsed.data.currentQuestion}
Candidate Answer: ${parsed.data.userAnswer}
Observable Speech Notes: ${parsed.data.speechMetrics ? JSON.stringify(parsed.data.speechMetrics) : 'Typed answer (no audio metrics)'}`,
      thinkingLevel: 'medium',
      schema: {
        type: 'object',
        properties: {
          verdict: { type: 'string', enum: ['Correct', 'Partially Correct', 'Incorrect'] },
          scoreOutOf10: { type: 'integer' },
          technicalScore: { type: 'integer' },
          communicationScore: { type: 'integer' },
          whatsMissing: { type: 'string' },
          whatsWrong: { type: 'string' },
          grammarAndClarityNote: { type: 'string' },
          correctAnswerEn: { type: 'string' },
          gujaratiExplanation: { type: 'string' },
          betterInterviewAnswer: { type: 'string' },
          speechIndicatorNote: { type: 'string' },
          nextQuestion: { type: 'string' },
          nextTopic: { type: 'string' },
        },
        required: [
          'verdict',
          'scoreOutOf10',
          'technicalScore',
          'communicationScore',
          'whatsMissing',
          'whatsWrong',
          'grammarAndClarityNote',
          'correctAnswerEn',
          'gujaratiExplanation',
          'betterInterviewAnswer',
          'nextQuestion',
          'nextTopic',
        ],
      },
    });
    res.json(evalData);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 5. AI Mock Interview — Final Report Summary
const mockSummarySchema = z.object({
  mode: z.string().min(1).max(120),
  turns: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
        verdict: z.string(),
        scoreOutOf10: z.number(),
        technicalScore: z.number(),
        communicationScore: z.number(),
        topic: z.string().optional(),
      })
    )
    .min(1)
    .max(30),
});

app.post('/api/ai/mock-interview/summary', async (req: Request, res: Response) => {
  const parsed = mockSummarySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Need at least one answered question to build a report.' });
    return;
  }
  try {
    const data = await callGeminiJson({
      systemInstruction: `${MENTOR_BASE_STYLE} Generate an honest, encouraging final interview report based strictly on the provided turns.`,
      input: JSON.stringify(parsed.data),
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          overallScore: { type: 'integer' },
          technicalScore: { type: 'integer' },
          communicationScore: { type: 'integer' },
          strongTopics: { type: 'array', items: { type: 'string' } },
          weakTopics: { type: 'array', items: { type: 'string' } },
          incorrectQuestions: { type: 'array', items: { type: 'string' } },
          summaryEn: { type: 'string' },
          summaryGu: { type: 'string' },
          improvementPlan: { type: 'string' },
          recommendedNextMock: { type: 'string' },
        },
        required: [
          'overallScore',
          'technicalScore',
          'communicationScore',
          'strongTopics',
          'weakTopics',
          'summaryEn',
          'summaryGu',
          'improvementPlan',
          'recommendedNextMock',
        ],
      },
    });
    res.json(data);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 5b. Single Interview Question Voice/Text Answer Evaluation
const singleEvalSchema = z.object({
  question: z.string().min(3).max(1000),
  expectedAnswer: z.string().max(3000).optional().default(''),
  userAnswer: z.string().min(1).max(4000),
  category: z.string().max(120).optional().default('Java Backend'),
  speechMetrics: z
    .object({
      wordCount: z.number().optional(),
      fillerCount: z.number().optional(),
      durationSeconds: z.number().optional(),
    })
    .optional(),
});

app.post('/api/ai/interview-answer-eval', async (req: Request, res: Response) => {
  const parsed = singleEvalSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide your spoken or typed answer.' });
    return;
  }
  try {
    const data = await callGeminiJson({
      systemInstruction: `${MENTOR_BASE_STYLE}
Evaluate this fresher's answer to a single interview question. Be honest, fair, and encouraging. Write everything in clear, simple English.`,
      input: `Category: ${parsed.data.category}
Interview Question: ${parsed.data.question}
Reference Good Answer: ${parsed.data.expectedAnswer || 'Evaluate using standard Java backend knowledge'}
Candidate Answer: ${parsed.data.userAnswer}
Observable Speech Metrics: ${parsed.data.speechMetrics ? JSON.stringify(parsed.data.speechMetrics) : 'Typed answer'}`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          verdict: { type: 'string', enum: ['Strong Answer', 'Partially Correct', 'Needs Improvement'] },
          scoreOutOf10: { type: 'integer' },
          whatYouGotRight: { type: 'string' },
          whatsMissing: { type: 'string' },
          grammarAndClarityTip: { type: 'string' },
          betterInterviewAnswer: { type: 'string' },
          simpleExplanation: { type: 'string' },
          speechNote: { type: 'string' },
        },
        required: [
          'verdict',
          'scoreOutOf10',
          'whatYouGotRight',
          'whatsMissing',
          'grammarAndClarityTip',
          'betterInterviewAnswer',
          'simpleExplanation',
        ],
      },
    });
    res.json(data);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 6. AI Resume Analyzer (PDF/DOCX/TXT Upload or Pasted Text)
app.post('/api/ai/resume/analyze', upload.single('resume'), async (req: Request, res: Response) => {
  try {
    const targetRole = typeof req.body.targetRole === 'string' ? req.body.targetRole.slice(0, 150) : 'Java Backend Developer (Fresher)';
    const jobDescription = typeof req.body.jobDescription === 'string' ? req.body.jobDescription.slice(0, 5000) : '';
    const pastedText = typeof req.body.resumeText === 'string' ? req.body.resumeText.slice(0, 20000) : '';

    let fileName = 'Pasted Resume Text';
    let geminiInput: string | Array<Record<string, unknown>> = '';

    if (req.file) {
      fileName = req.file.originalname.slice(0, 180);
      const ext = path.extname(fileName).toLowerCase();
      if (ext === '.pdf' || req.file.mimetype === 'application/pdf') {
        geminiInput = [
          {
            type: 'document',
            mime_type: 'application/pdf',
            data: req.file.buffer.toString('base64'),
          },
          {
            type: 'text',
            text: `Analyze this fresher resume for the target role: ${targetRole}.\nOptional Job Description:\n${jobDescription || 'Not provided'}`,
          },
        ];
      } else if (ext === '.docx') {
        const extracted = await mammoth.extractRawText({ buffer: req.file.buffer });
        geminiInput = `Target Role: ${targetRole}\nJob Description:\n${jobDescription || 'Not provided'}\n\nResume Text (${fileName}):\n${extracted.value.slice(0, 20000)}`;
      } else {
        const txt = req.file.buffer.toString('utf8');
        geminiInput = `Target Role: ${targetRole}\nJob Description:\n${jobDescription || 'Not provided'}\n\nResume Text (${fileName}):\n${txt.slice(0, 20000)}`;
      }
    } else if (pastedText.trim().length > 30) {
      geminiInput = `Target Role: ${targetRole}\nJob Description:\n${jobDescription || 'Not provided'}\n\nResume Text:\n${pastedText}`;
    } else {
      res.status(400).json({ error: 'Please upload a PDF/DOCX/TXT file or paste your resume text.' });
      return;
    }

    const analysis = await callGeminiJson({
      systemInstruction: `${MENTOR_BASE_STYLE}
Analyze this resume strictly and honestly for a fresher Java Backend Developer.
CRITICAL RULES:
- Clearly remember that ATS scores are rough estimates, NOT guaranteed scores from any specific company ATS software.
- NEVER invent fake work experience, achievements, companies, certifications, or skills the candidate did not list.
- When rewriting summary/bullets, ONLY polish wording using facts already present in the resume (use [Add your real metric here] placeholders if needed).
- Provide a simple, beginner-friendly English explanation alongside professional resume advice.`,
      input: geminiInput,
      thinkingLevel: 'medium',
      schema: {
        type: 'object',
        properties: {
          atsEstimateScore: { type: 'integer' },
          skillsMatchScore: { type: 'integer' },
          keywordMatchScore: { type: 'integer' },
          formattingIssues: { type: 'array', items: { type: 'string' } },
          missingSections: { type: 'array', items: { type: 'string' } },
          experienceRelevance: { type: 'string' },
          educationRelevance: { type: 'string' },
          projectRelevance: { type: 'string' },
          contactInfoIssues: { type: 'array', items: { type: 'string' } },
          shouldAdd: { type: 'array', items: { type: 'string' } },
          shouldRemove: { type: 'array', items: { type: 'string' } },
          shouldModify: { type: 'array', items: { type: 'string' } },
          missingTechnicalSkills: { type: 'array', items: { type: 'string' } },
          recommendedKeywords: { type: 'array', items: { type: 'string' } },
          summaryEvaluation: { type: 'string' },
          projectsEvaluation: { type: 'string' },
          gujaratiOverview: { type: 'string' },
          improvedSummary: { type: 'string' },
          improvedBullets: { type: 'array', items: { type: 'string' } },
          improvedSkillsSection: { type: 'string' },
          fullImprovedDraft: { type: 'string' },
        },
        required: [
          'atsEstimateScore',
          'skillsMatchScore',
          'keywordMatchScore',
          'formattingIssues',
          'missingSections',
          'shouldAdd',
          'shouldRemove',
          'shouldModify',
          'missingTechnicalSkills',
          'recommendedKeywords',
          'gujaratiOverview',
          'improvedSummary',
          'improvedBullets',
          'fullImprovedDraft',
        ],
      },
    });

    res.json({ fileName, targetRole, ...analysis });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 7. Company-Specific Interview Preparation (Grounded Web Context)
const companyPrepSchema = z.object({
  companyName: z.string().min(1).max(150),
  role: z.string().min(1).max(150),
  websiteUrl: z.string().max(400).optional().default(''),
  jobDescription: z.string().max(8000).optional().default(''),
  linkedinUrl: z.string().max(400).optional().default(''),
  recruiterNotes: z.string().max(3000).optional().default(''),
});

app.post('/api/ai/company-prep', async (req: Request, res: Response) => {
  const parsed = companyPrepSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide Company Name and Job Role.' });
    return;
  }

  const websiteValid = parsed.data.websiteUrl && isSafePublicUrl(parsed.data.websiteUrl);
  const linkedinProvided = Boolean(parsed.data.linkedinUrl?.trim());
  const tools: Array<Record<string, unknown>> = [{ type: 'google_search' }];
  if (websiteValid && !parsed.data.websiteUrl.includes('linkedin.com')) {
    tools.push({ type: 'url_context' });
  }

  try {
    const { text, sources } = await callGeminiText({
      systemInstruction: `${MENTOR_BASE_STYLE}
You are preparing a fresher for a Java Backend Developer interview at the specified company.
CRITICAL HONESTY RULES:
- Never claim to access login-protected or private LinkedIn profiles. If a LinkedIn URL is given, clearly state that you cannot open private LinkedIn pages and invite the student to paste any public details.
- Never fabricate the HR person's interview style, personal question history, or fake past candidate stories.
- Only list expected interview rounds when supported by publicly available evidence or mark them clearly as "Typical industry rounds (confirm with recruiter)".
- Organize clearly in clean Markdown headings with simple, clear English answers and beginner analogies:
  1. Company Introduction & Domain
  2. Required Skills (from Job Description & public sources)
  3. Expected Interview Rounds (with honesty note)
  4. Technical Questions (with simple English answers + quick tip)
  5. HR & Telephone Screening Questions (with simple English answers)
  6. How to Introduce Myself (customized for a BCA fresher)
  7. Why Should We Hire You?
  8. Why Do You Want to Join ${parsed.data.companyName}?
  9. Smart Questions to Ask the Interviewer`,
      input: `Company: ${parsed.data.companyName}
Role: ${parsed.data.role}
Public Website URL: ${websiteValid ? parsed.data.websiteUrl : 'Not provided / invalid URL'}
Job Description: ${parsed.data.jobDescription || 'Not provided'}
HR LinkedIn URL provided: ${linkedinProvided ? 'YES (do NOT claim to scrape/read login-protected profile; ask user to paste public summary if relevant)' : 'No'}
Recruiter / Public Notes pasted by user: ${parsed.data.recruiterNotes || 'None'}`,
      tools,
      thinkingLevel: 'medium',
    });

    res.json({
      markdown: text,
      sources,
      linkedinNotice: linkedinProvided
        ? 'Note: Login-protected LinkedIn profiles cannot be accessed automatically. Paste any public recruiter/role details in the Notes box if you want tailored questions.'
        : null,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 8. English Speaking Practice Tutor
const englishSchema = z.object({
  mode: z.enum(['Daily Conversation', 'Java Interview Speaking', 'HR Interview Speaking', 'Grammar & Sentence Fix']),
  history: z
    .array(z.object({ role: z.enum(['user', 'tutor']), text: z.string().max(1500) }))
    .max(16)
    .optional()
    .default([]),
  userMessage: z.string().min(1).max(2000),
  speechMetrics: z
    .object({
      wordCount: z.number().optional(),
      fillerCount: z.number().optional(),
    })
    .optional(),
});

app.post('/api/ai/english-tutor', async (req: Request, res: Response) => {
  const parsed = englishSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please type or speak a message to practice.' });
    return;
  }
  try {
    const data = await callGeminiJson({
      systemInstruction: `${MENTOR_BASE_STYLE}
You are a warm, supportive English Speaking Tutor helping a beginner BCA fresher speak clear, natural English in MNC interviews.
Always:
- Gently fix grammar errors without making the student feel shy.
- Provide a natural, upgraded professional version of their sentence.
- Explain the grammar rule in very simple English (inside tutorReplyGu/grammarTipGu fields as plain English).
- Give 2-3 useful vocabulary words with simple English meaning and pronunciation guide (phonetic syllables).
- Reply naturally in conversation to keep them speaking.`,
      input: `Practice Mode: ${parsed.data.mode}
Recent Conversation: ${JSON.stringify(parsed.data.history.slice(-6))}
Student Said: ${parsed.data.userMessage}
Speech Notes: ${parsed.data.speechMetrics ? JSON.stringify(parsed.data.speechMetrics) : 'Typed message'}`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          tutorReplyEn: { type: 'string' },
          tutorReplyGu: { type: 'string' },
          correctedSentence: { type: 'string' },
          betterProfessionalVersion: { type: 'string' },
          grammarTipGu: { type: 'string' },
          pronunciationTips: { type: 'array', items: { type: 'string' } },
          vocabulary: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                word: { type: 'string' },
                meaningGu: { type: 'string' },
                example: { type: 'string' },
              },
              required: ['word', 'meaningGu', 'example'],
            },
          },
        },
        required: ['tutorReplyEn', 'tutorReplyGu', 'correctedSentence', 'betterProfessionalVersion', 'grammarTipGu', 'vocabulary'],
      },
    });
    res.json(data);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 9. Personalized Study Recommendations based on REAL progress
const recommendSchema = z.object({
  completedTopics: z.number().min(0),
  totalTopics: z.number().min(1),
  codingSolved: z.number().min(0),
  interviewLearned: z.number().min(0),
  mockCount: z.number().min(0),
  avgMockScore: z.number().min(0).max(10),
  weakTopics: z.array(z.string()).max(15),
  pendingSubjects: z.array(z.string()).max(10),
});

app.post('/api/ai/recommend-study', async (req: Request, res: Response) => {
  const parsed = recommendSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid progress metrics.' });
    return;
  }
  try {
    const data = await callGeminiJson({
      systemInstruction: `${MENTOR_BASE_STYLE} Give concrete, realistic study recommendations based ONLY on the student's actual numbers below.`,
      input: JSON.stringify(parsed.data),
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          headlineEn: { type: 'string' },
          adviceGu: { type: 'string' },
          nextSteps: { type: 'array', items: { type: 'string' } },
          weeklyFocusPlan: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                day: { type: 'string' },
                focus: { type: 'string' },
                duration: { type: 'string' },
              },
              required: ['day', 'focus', 'duration'],
            },
          },
        },
        required: ['headlineEn', 'adviceGu', 'nextSteps', 'weeklyFocusPlan'],
      },
    });
    res.json(data);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Error handler for multer / body parse errors
app.use((err: Error, _req: Request, res: Response, _next: express.NextFunction) => {
  res.status(400).json({ error: err.message || 'Invalid request payload.' });
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Java Backend Developer Academy server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
