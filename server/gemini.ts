import { GoogleGenAI } from '@google/genai';

export const GEMINI_MODEL = 'gemini-helium';

let cachedClient: GoogleGenAI | null = null;

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length === 0) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export interface JsonCallOptions {
  systemInstruction: string;
  input: string | Array<Record<string, unknown>>;
  schema?: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
  maxRetries?: number;
}

export async function callGeminiJson<T = Record<string, unknown>>(
  options: JsonCallOptions
): Promise<T> {
  const ai = getGeminiClient();
  const maxRetries = options.maxRetries ?? 2;
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const responseFormat: Record<string, unknown> = {
        type: 'text',
        mime_type: 'application/json',
      };
      if (options.schema) {
        responseFormat.schema = options.schema;
      }

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: options.input as never,
        system_instruction: options.systemInstruction,
        response_format: responseFormat as never,
        generation_config: options.thinkingLevel
          ? { thinking_level: options.thinkingLevel }
          : undefined,
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Gemini returned an empty response.');
      }

      // Safely strip accidental markdown fences if present
      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      return JSON.parse(cleaned) as T;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        attempt < maxRetries &&
        (msg.includes('429') ||
          msg.includes('503') ||
          msg.includes('500') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('JSON'));
      if (!isRetryable) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export async function callGeminiText(options: {
  systemInstruction: string;
  input: string | Array<Record<string, unknown>>;
  tools?: Array<Record<string, unknown>>;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
}): Promise<{ text: string; sources: Array<{ url: string; title?: string }> }> {
  const ai = getGeminiClient();
  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    input: options.input as never,
    system_instruction: options.systemInstruction,
    tools: options.tools as never,
    generation_config: options.thinkingLevel
      ? { thinking_level: options.thinkingLevel }
      : undefined,
    store: false,
  });

  const text = interaction.output_text?.trim() ?? '';
  const sources: Array<{ url: string; title?: string }> = [];
  const seen = new Set<string>();

  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({ url: ann.url, title: ann.title });
            }
          }
        }
      }
    }
  }

  return { text, sources };
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      message: 'AI mentor is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
    };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'The configured Gemini API key was rejected. Please verify it in Settings > Secrets.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please wait a moment and retry.',
    };
  }
  return {
    status: 500,
    message: msg.slice(0, 350) || 'An unexpected AI service error occurred.',
  };
}
