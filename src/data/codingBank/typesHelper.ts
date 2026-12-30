import type { CodeLanguage, CodingQuestion, DryRunRow } from '../../types';

export interface CompactProblem {
  id: string;
  title: string;
  category?: CodingQuestion['category'];
  subCategory: string;
  language?: CodeLanguage;
  difficulty: CodingQuestion['difficulty'];
  problem: string;
  input: string;
  output: string;
  code: string;
  starter?: string;
  explain: string;
  mistakes?: string[];
  interview?: string[];
  dryRun?: DryRunRow[];
}

export function buildQuestion(
  p: CompactProblem,
  defaultCategory: CodingQuestion['category'],
  defaultLanguage: CodeLanguage
): CodingQuestion {
  const category = p.category ?? defaultCategory;
  const language = p.language ?? defaultLanguage;
  const code = p.code.trim();
  const starter =
    p.starter?.trim() ??
    (language === 'java'
      ? `public class Main {\n    public static void main(String[] args) {\n        // TODO: ${p.title}\n        // Sample input: ${p.input}\n        // Expected output: ${p.output}\n    }\n}`
      : language === 'sql'
      ? `-- ${p.title}\n-- Write your SQL query below\nSELECT * FROM employees LIMIT 5;`
      : language === 'mongodb'
      ? `// ${p.title}\n// Write your MongoDB query below\ndb.orders.find({})`
      : language === 'python'
      ? `# ${p.title}\n# Sample input: ${p.input}\n# TODO: write your solution here\n`
      : `// ${p.title}\n// Sample input: ${p.input}\n// TODO: write your solution here\n`);

  const defaultDryRun: DryRunRow[] = [
    {
      step: 1,
      action: 'Read input',
      variables: `input = ${p.input}`,
      explanationGu: `Start with the given sample input (${p.input}).`,
    },
    {
      step: 2,
      action: 'Apply core logic',
      variables: p.subCategory,
      explanationGu: p.explain,
    },
    {
      step: 3,
      action: 'Produce result',
      variables: `output = ${p.output}`,
      explanationGu: `Verify that the final output matches: ${p.output}.`,
    },
  ];

  return {
    id: p.id,
    title: p.title,
    category,
    subCategory: p.subCategory,
    language,
    difficulty: p.difficulty,
    problemStatement: p.problem,
    sampleInput: p.input,
    expectedOutput: p.output,
    starterCode: starter,
    solutionCode: code,
    explanationGu: p.explain,
    explanationEn: p.explain,
    dryRun: p.dryRun ?? defaultDryRun,
    commonMistakes: p.mistakes ?? [
      'Not checking edge cases such as empty input, zero, or negative values.',
      'Forgetting proper boundary conditions inside loops or queries.',
    ],
    relatedInterviewQuestions: p.interview ?? [
      `What is the time and space complexity of solving "${p.title}"?`,
      `How would you handle invalid or null inputs for this problem?`,
    ],
  };
}
