import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

export interface RuntimeCapabilities {
  java: boolean;
  python: boolean;
  javascript: boolean;
  sql: boolean;
  mongodbSandbox: boolean;
}

export interface CodeRunResult {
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

function hasBinary(cmd: string): boolean {
  try {
    execFileSync('which', [cmd], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

export function detectRuntimeCapabilities(): RuntimeCapabilities {
  const hasJava = hasBinary('javac') && hasBinary('java');
  const hasPython = hasBinary('python3');
  return {
    java: hasJava,
    python: hasPython,
    javascript: true,
    sql: hasPython,
    mongodbSandbox: true,
  };
}

function runSubprocess(
  command: string,
  args: string[],
  stdinData: string,
  timeoutMs: number,
  cwd?: string
): Promise<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean; elapsedMs: number }> {
  const start = Date.now();
  return new Promise((resolve) => {
    const child = execFile(
      command,
      args,
      {
        cwd,
        env: { PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8' },
        timeout: timeoutMs,
        maxBuffer: 256 * 1024,
        shell: false,
      },
      (error, stdout, stderr) => {
        const elapsedMs = Date.now() - start;
        if (error && 'killed' in error && error.killed) {
          resolve({
            stdout: stdout || '',
            stderr: (stderr || '') + `\nExecution timed out after ${timeoutMs}ms.`,
            exitCode: null,
            timedOut: true,
            elapsedMs,
          });
          return;
        }
        const exitCode = error && typeof (error as { code?: number }).code === 'number'
          ? (error as { code: number }).code
          : error
            ? 1
            : 0;
        resolve({
          stdout: stdout || '',
          stderr: stderr || (error && !stderr ? error.message : ''),
          exitCode,
          timedOut: false,
          elapsedMs,
        });
      }
    );

    if (child.stdin) {
      child.stdin.on('error', () => {
        // Ignore broken pipe if subprocess exits before reading stdin
      });
      child.stdin.end(stdinData || '');
    }
  });
}

function runJavaScriptSandboxed(code: string, stdinData: string): CodeRunResult {
  const start = Date.now();
  const outputLines: string[] = [];
  const errorLines: string[] = [];
  const inputLines = (stdinData || '').split(/\r?\n/);
  let inputIdx = 0;

  const formatVal = (val: unknown): string => {
    if (typeof val === 'string') return val;
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  };

  const sandboxConsole = {
    log: (...args: unknown[]) => {
      if (outputLines.length < 200) outputLines.push(args.map(formatVal).join(' '));
    },
    error: (...args: unknown[]) => {
      if (errorLines.length < 100) errorLines.push(args.map(formatVal).join(' '));
    },
    warn: (...args: unknown[]) => {
      if (outputLines.length < 200) outputLines.push('[WARN] ' + args.map(formatVal).join(' '));
    },
  };

  const context = vm.createContext(
    {
      console: sandboxConsole,
      readLine: () => inputLines[inputIdx++] ?? '',
      INPUT: stdinData || '',
      Math,
      JSON,
      Date,
      Array,
      Object,
      String,
      Number,
      Boolean,
      Map,
      Set,
      RegExp,
      parseInt,
      parseFloat,
      isNaN,
      isFinite,
    },
    { codeGeneration: { strings: false, wasm: false } }
  );

  try {
    const script = new vm.Script(code, { filename: 'practice.js' });
    script.runInContext(context, { timeout: 2000, breakOnSigint: true });
    return {
      ok: errorLines.length === 0,
      language: 'javascript',
      runtimeAvailable: true,
      executionMode: 'native-sandbox',
      stdout: outputLines.join('\n'),
      stderr: errorLines.join('\n'),
      executionTimeMs: Date.now() - start,
    };
  } catch (err) {
    return {
      ok: false,
      language: 'javascript',
      runtimeAvailable: true,
      executionMode: 'native-sandbox',
      stdout: outputLines.join('\n'),
      stderr: err instanceof Error ? err.message : String(err),
      executionTimeMs: Date.now() - start,
    };
  }
}

async function runPythonSandboxed(code: string, stdinData: string): Promise<CodeRunResult> {
  if (!hasBinary('python3')) {
    return {
      ok: false,
      language: 'python',
      runtimeAvailable: false,
      executionMode: 'unavailable',
      stdout: '',
      stderr: '',
      executionTimeMs: 0,
      message: 'Python 3 is not installed on this server runtime.',
    };
  }

  // Wrap user script with strict memory and CPU guards before executing
  const wrapped = `
import resource, sys
try:
    resource.setrlimit(resource.RLIMIT_CPU, (2, 2))
    resource.setrlimit(resource.RLIMIT_AS, (256 * 1024 * 1024, 256 * 1024 * 1024))
except Exception:
    pass
${code}
`;
  const result = await runSubprocess('python3', ['-I', '-c', wrapped], stdinData, 2800);
  return {
    ok: result.exitCode === 0 && !result.timedOut,
    language: 'python',
    runtimeAvailable: true,
    executionMode: 'native-sandbox',
    stdout: result.stdout.slice(0, 16000),
    stderr: result.stderr.slice(0, 8000),
    executionTimeMs: result.elapsedMs,
  };
}

async function runSqlInMemory(sqlQuery: string): Promise<CodeRunResult> {
  if (!hasBinary('python3')) {
    return {
      ok: false,
      language: 'sql',
      runtimeAvailable: false,
      executionMode: 'unavailable',
      stdout: '',
      stderr: '',
      executionTimeMs: 0,
      message: 'SQLite runner requires Python 3, which is not available in this runtime.',
    };
  }

  const pyScript = `
import json, sqlite3, sys

query = sys.stdin.read()
conn = sqlite3.connect(":memory:")
conn.row_factory = sqlite3.Row
cur = conn.cursor()

# Seed realistic Java Backend practice schema
cur.executescript("""
CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT NOT NULL
);
CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  salary INTEGER NOT NULL,
  department_id INTEGER,
  city TEXT,
  FOREIGN KEY (department_id) REFERENCES departments(id)
);
CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT NOT NULL
);
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL,
  stock INTEGER NOT NULL
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER,
  product_id INTEGER,
  quantity INTEGER NOT NULL,
  status TEXT NOT NULL,
  order_date TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

INSERT INTO departments VALUES (1, 'Backend Engineering', 'Bengaluru'), (2, 'Platform & Cloud', 'Pune'), (3, 'QA & Automation', 'Hyderabad'), (4, 'HR', 'Ahmedabad');
INSERT INTO employees VALUES
  (1, 'Aarav Patel', 'Junior Java Developer', 45000, 1, 'Ahmedabad'),
  (2, 'Priya Shah', 'Spring Boot Developer', 65000, 1, 'Bengaluru'),
  (3, 'Rohan Mehta', 'Senior Backend Architect', 120000, 1, 'Bengaluru'),
  (4, 'Sneha Joshi', 'Cloud Engineer', 82000, 2, 'Pune'),
  (5, 'Vikram Desai', 'DevOps Engineer', 78000, 2, 'Pune'),
  (6, 'Neha Parmar', 'QA Engineer', 50000, 3, 'Hyderabad'),
  (7, 'Karan Solanki', 'Java Intern', 25000, 1, 'Surat'),
  (8, 'Anjali Verma', 'HR Specialist', 55000, 4, 'Ahmedabad');
INSERT INTO customers VALUES
  (1, 'Dev Patel', 'dev@example.com', 'Ahmedabad'),
  (2, 'Meera Nair', 'meera@example.com', 'Kochi'),
  (3, 'Siddharth Rao', 'sid@example.com', 'Bengaluru'),
  (4, 'Pooja Kulkarni', 'pooja@example.com', 'Pune');
INSERT INTO products VALUES
  (1, 'Mechanical Keyboard', 'Electronics', 3500, 40),
  (2, 'Laptop Stand', 'Accessories', 1200, 80),
  (3, 'Java Complete Guide', 'Books', 850, 120),
  (4, 'USB-C Hub', 'Electronics', 2200, 60);
INSERT INTO orders VALUES
  (101, 1, 1, 1, 'DELIVERED', '2026-11-10'),
  (102, 1, 3, 2, 'DELIVERED', '2026-11-15'),
  (103, 2, 2, 1, 'SHIPPED', '2026-12-01'),
  (104, 3, 4, 2, 'PENDING', '2026-12-12'),
  (105, 4, 1, 1, 'DELIVERED', '2026-12-18');
""")

try:
    # Block attach/pragma filesystem ops
    lowered = query.lower()
    if 'attach ' in lowered or 'load_extension' in lowered:
        raise ValueError("ATTACH and load_extension are disabled in this practice sandbox.")
    statements = [s.strip() for s in query.split(';') if s.strip()]
    if not statements:
        raise ValueError("Please enter a SQL query to run.")
    last_cols = []
    last_rows = []
    messages = []
    for stmt in statements:
        cur.execute(stmt)
        if cur.description:
            last_cols = [d[0] for d in cur.description]
            fetched = cur.fetchmany(200)
            last_rows = [dict(r) for r in fetched]
        else:
            messages.append(f"Executed OK. Rows affected: {cur.rowcount}")
    print(json.dumps({
        "ok": True,
        "columns": last_cols,
        "rows": last_rows,
        "messages": messages,
    }))
except Exception as e:
    print(json.dumps({"ok": False, "error": str(e)}))
`;

  const result = await runSubprocess('python3', ['-I', '-c', pyScript], sqlQuery, 2500);
  if (result.timedOut) {
    return {
      ok: false,
      language: 'sql',
      runtimeAvailable: true,
      executionMode: 'in-memory-sqlite',
      stdout: '',
      stderr: 'SQL query timed out after 2500ms.',
      executionTimeMs: result.elapsedMs,
    };
  }
  try {
    const parsed = JSON.parse(result.stdout || '{}') as {
      ok?: boolean;
      columns?: string[];
      rows?: Array<Record<string, unknown>>;
      messages?: string[];
      error?: string;
    };
    if (!parsed.ok) {
      return {
        ok: false,
        language: 'sql',
        runtimeAvailable: true,
        executionMode: 'in-memory-sqlite',
        stdout: '',
        stderr: parsed.error || result.stderr || 'SQL execution error.',
        executionTimeMs: result.elapsedMs,
      };
    }
    const cols = parsed.columns ?? [];
    const rows = parsed.rows ?? [];
    const summaryText = parsed.messages?.length
      ? parsed.messages.join('\n')
      : `Returned ${rows.length} row(s) from in-memory SQLite practice DB.`;
    return {
      ok: true,
      language: 'sql',
      runtimeAvailable: true,
      executionMode: 'in-memory-sqlite',
      stdout: summaryText,
      stderr: '',
      executionTimeMs: result.elapsedMs,
      tableData: cols.length ? { columns: cols, rows, rowCount: rows.length } : undefined,
      message: 'Executed on an ephemeral in-memory SQLite database preloaded with departments, employees, customers, products, and orders tables.',
    };
  } catch {
    return {
      ok: false,
      language: 'sql',
      runtimeAvailable: true,
      executionMode: 'in-memory-sqlite',
      stdout: result.stdout,
      stderr: result.stderr || 'Failed to parse SQL execution response.',
      executionTimeMs: result.elapsedMs,
    };
  }
}

function createSampleMongoData(): Record<string, Array<Record<string, unknown>>> {
  return {
    users: [
      { _id: 'u1', name: 'Aarav Patel', role: 'Java Developer', city: 'Ahmedabad', experience: 0, skills: ['Java', 'SQL', 'Spring Boot'], salary: 450000 },
      { _id: 'u2', name: 'Priya Shah', role: 'Backend Engineer', city: 'Bengaluru', experience: 2, skills: ['Java', 'Spring Boot', 'MongoDB', 'Kafka'], salary: 900000 },
      { _id: 'u3', name: 'Rohan Mehta', role: 'Tech Lead', city: 'Pune', experience: 5, skills: ['Java', 'Microservices', 'Docker', 'AWS'], salary: 1800000 },
      { _id: 'u4', name: 'Sneha Joshi', role: 'Fresher Trainee', city: 'Surat', experience: 0, skills: ['Core Java', 'OOP', 'Git'], salary: 360000 },
    ],
    orders: [
      { _id: 'o101', customer: 'Aarav Patel', amount: 3500, status: 'DELIVERED', city: 'Ahmedabad', items: 1 },
      { _id: 'o102', customer: 'Priya Shah', amount: 2400, status: 'SHIPPED', city: 'Bengaluru', items: 2 },
      { _id: 'o103', customer: 'Aarav Patel', amount: 1700, status: 'PENDING', city: 'Ahmedabad', items: 2 },
      { _id: 'o104', customer: 'Rohan Mehta', amount: 6200, status: 'DELIVERED', city: 'Pune', items: 3 },
    ],
    products: [
      { _id: 'p1', name: 'Java Complete Reference', category: 'Books', price: 850, stock: 120 },
      { _id: 'p2', name: 'Spring Boot in Action', category: 'Books', price: 1150, stock: 60 },
      { _id: 'p3', name: 'Mechanical Keyboard', category: 'Hardware', price: 3500, stock: 40 },
    ],
  };
}

function matchMongoFilter(doc: Record<string, unknown>, filter: Record<string, unknown>): boolean {
  if (!filter || typeof filter !== 'object') return true;
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$and' && Array.isArray(cond)) {
      if (!cond.every((sub) => matchMongoFilter(doc, sub as Record<string, unknown>))) return false;
      continue;
    }
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchMongoFilter(doc, sub as Record<string, unknown>))) return false;
      continue;
    }
    const val = doc[key];
    if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
      const ops = cond as Record<string, unknown>;
      for (const [op, target] of Object.entries(ops)) {
        if (op === '$eq' && val !== target) return false;
        if (op === '$ne' && val === target) return false;
        if (op === '$gt' && !(typeof val === 'number' && typeof target === 'number' && val > target)) return false;
        if (op === '$gte' && !(typeof val === 'number' && typeof target === 'number' && val >= target)) return false;
        if (op === '$lt' && !(typeof val === 'number' && typeof target === 'number' && val < target)) return false;
        if (op === '$lte' && !(typeof val === 'number' && typeof target === 'number' && val <= target)) return false;
        if (op === '$in' && !(Array.isArray(target) && (Array.isArray(val) ? val.some((v) => target.includes(v)) : target.includes(val)))) return false;
      }
    } else if (Array.isArray(val)) {
      if (!val.includes(cond)) return false;
    } else if (val !== cond) {
      return false;
    }
  }
  return true;
}

function runMongoInMemorySandbox(queryText: string): CodeRunResult {
  const start = Date.now();
  const collections = createSampleMongoData();

  try {
    const cleaned = queryText.trim();
    const match = cleaned.match(/^db\.([a-zA-Z0-9_]+)\.(find|findOne|countDocuments|insertOne|updateOne|deleteOne|aggregate)\(([\s\S]*)\)\s*;?$/);
    if (!match) {
      return {
        ok: false,
        language: 'mongodb',
        runtimeAvailable: true,
        executionMode: 'in-memory-mongodb-sandbox',
        stdout: '',
        stderr: 'Supported sandbox syntax: db.<collection>.<find|findOne|countDocuments|insertOne|updateOne|deleteOne|aggregate>(...json args). Collections: users, orders, products.',
        executionTimeMs: Date.now() - start,
        message: 'In-memory MongoDB Practice Sandbox (no live MongoDB server connected).',
      };
    }

    const [, colName, op, rawArgs] = match;
    const docs = collections[colName];
    if (!docs) {
      return {
        ok: false,
        language: 'mongodb',
        runtimeAvailable: true,
        executionMode: 'in-memory-mongodb-sandbox',
        stdout: '',
        stderr: `Unknown sample collection "${colName}". Available: users, orders, products.`,
        executionTimeMs: Date.now() - start,
      };
    }

    // Parse JS object literal arguments safely inside a locked-down VM (no code generation, no globals)
    const argsVal = rawArgs.trim()
      ? vm.runInNewContext(`[${rawArgs}]`, Object.create(null), {
          timeout: 500,
          contextCodeGeneration: { strings: false, wasm: false },
        })
      : [];

    if (!Array.isArray(argsVal)) {
      throw new Error('Could not parse MongoDB query arguments.');
    }

    let result: unknown;
    if (op === 'find') {
      const filter = (argsVal[0] as Record<string, unknown>) || {};
      const projection = argsVal[1] as Record<string, number> | undefined;
      result = docs
        .filter((d) => matchMongoFilter(d, filter))
        .map((d) => {
          if (!projection || typeof projection !== 'object') return d;
          const out: Record<string, unknown> = {};
          const keys = Object.keys(projection);
          const includeMode = keys.some((k) => projection[k] === 1);
          if (includeMode) {
            if (projection._id !== 0) out._id = d._id;
            for (const k of keys) if (projection[k] === 1) out[k] = d[k];
          } else {
            Object.assign(out, d);
            for (const k of keys) if (projection[k] === 0) delete out[k];
          }
          return out;
        });
    } else if (op === 'findOne') {
      const filter = (argsVal[0] as Record<string, unknown>) || {};
      result = docs.find((d) => matchMongoFilter(d, filter)) ?? null;
    } else if (op === 'countDocuments') {
      const filter = (argsVal[0] as Record<string, unknown>) || {};
      result = { count: docs.filter((d) => matchMongoFilter(d, filter)).length };
    } else if (op === 'insertOne') {
      const newDoc = (argsVal[0] as Record<string, unknown>) || {};
      const inserted = { _id: `new_${Date.now()}`, ...newDoc };
      docs.push(inserted);
      result = { acknowledged: true, insertedId: inserted._id, document: inserted };
    } else if (op === 'updateOne') {
      const filter = (argsVal[0] as Record<string, unknown>) || {};
      const update = (argsVal[1] as { $set?: Record<string, unknown> }) || {};
      const target = docs.find((d) => matchMongoFilter(d, filter));
      if (target && update.$set) {
        Object.assign(target, update.$set);
        result = { acknowledged: true, matchedCount: 1, modifiedCount: 1, updatedDoc: target };
      } else {
        result = { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
      }
    } else if (op === 'deleteOne') {
      const filter = (argsVal[0] as Record<string, unknown>) || {};
      const idx = docs.findIndex((d) => matchMongoFilter(d, filter));
      if (idx >= 0) {
        const [removed] = docs.splice(idx, 1);
        result = { acknowledged: true, deletedCount: 1, deleted: removed };
      } else {
        result = { acknowledged: true, deletedCount: 0 };
      }
    } else if (op === 'aggregate') {
      const pipeline = Array.isArray(argsVal[0]) ? (argsVal[0] as Array<Record<string, unknown>>) : [];
      let current = [...docs];
      for (const stage of pipeline) {
        if ('$match' in stage) {
          current = current.filter((d) => matchMongoFilter(d, stage.$match as Record<string, unknown>));
        } else if ('$group' in stage) {
          const grp = stage.$group as Record<string, unknown>;
          const groupKey = typeof grp._id === 'string' && grp._id.startsWith('$') ? grp._id.slice(1) : null;
          const buckets = new Map<string, Array<Record<string, unknown>>>();
          for (const d of current) {
            const k = groupKey ? String(d[groupKey] ?? 'null') : 'all';
            if (!buckets.has(k)) buckets.set(k, []);
            buckets.get(k)!.push(d);
          }
          const grouped: Array<Record<string, unknown>> = [];
          for (const [k, items] of buckets.entries()) {
            const row: Record<string, unknown> = { _id: groupKey ? k : null };
            for (const [field, expr] of Object.entries(grp)) {
              if (field === '_id') continue;
              const eObj = expr as Record<string, unknown>;
              if (eObj && '$sum' in eObj) {
                const s = eObj.$sum;
                row[field] =
                  s === 1
                    ? items.length
                    : typeof s === 'string' && s.startsWith('$')
                      ? items.reduce((acc, it) => acc + (Number(it[s.slice(1)]) || 0), 0)
                      : 0;
              } else if (eObj && '$avg' in eObj && typeof eObj.$avg === 'string' && eObj.$avg.startsWith('$')) {
                const prop = eObj.$avg.slice(1);
                row[field] = items.length ? Math.round(items.reduce((acc, it) => acc + (Number(it[prop]) || 0), 0) / items.length) : 0;
              }
            }
            grouped.push(row);
          }
          current = grouped;
        } else if ('$sort' in stage) {
          const sortSpec = stage.$sort as Record<string, number>;
          const [sortField, dir] = Object.entries(sortSpec)[0] ?? [];
          if (sortField) {
            current.sort((a, b) => {
              const av = a[sortField];
              const bv = b[sortField];
              if (av === bv) return 0;
              return (Number(av) > Number(bv) || String(av) > String(bv) ? 1 : -1) * (dir < 0 ? -1 : 1);
            });
          }
        } else if ('$limit' in stage) {
          current = current.slice(0, Number(stage.$limit) || 10);
        }
      }
      result = current;
    }

    return {
      ok: true,
      language: 'mongodb',
      runtimeAvailable: true,
      executionMode: 'in-memory-mongodb-sandbox',
      stdout: JSON.stringify(result, null, 2),
      stderr: '',
      executionTimeMs: Date.now() - start,
      message: 'Executed in an honest in-memory practice sandbox over sample users, orders, and products collections (no live MongoDB server connected).',
    };
  } catch (err) {
    return {
      ok: false,
      language: 'mongodb',
      runtimeAvailable: true,
      executionMode: 'in-memory-mongodb-sandbox',
      stdout: '',
      stderr: err instanceof Error ? err.message : String(err),
      executionTimeMs: Date.now() - start,
      message: 'In-memory MongoDB Practice Sandbox',
    };
  }
}

async function runJavaIfInstalled(code: string, stdinData: string): Promise<CodeRunResult> {
  if (!hasBinary('javac') || !hasBinary('java')) {
    return {
      ok: false,
      language: 'java',
      runtimeAvailable: false,
      executionMode: 'unavailable',
      stdout: '',
      stderr: '',
      executionTimeMs: 0,
      message:
        'A local JDK (javac / java) is not installed on this hosting runtime, so Java code cannot be compiled directly here. Use "AI Code Review & Dry Run" to verify compilation errors, logic, step-by-step variable changes, expected output, and a simple English explanation.',
    };
  }

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'java-lab-'));
  try {
    const classMatch = code.match(/public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
    const className = classMatch ? classMatch[1] : 'Main';
    const filePath = path.resolve(tmpDir, `${className}.java`);
    if (!filePath.startsWith(tmpDir + path.sep)) {
      throw new Error('Invalid Java class name.');
    }
    await fs.writeFile(filePath, code, 'utf8');

    const compile = await runSubprocess('javac', [filePath], '', 5000, tmpDir);
    if (compile.exitCode !== 0) {
      return {
        ok: false,
        language: 'java',
        runtimeAvailable: true,
        executionMode: 'native-sandbox',
        stdout: '',
        stderr: compile.stderr || 'Compilation failed.',
        executionTimeMs: compile.elapsedMs,
      };
    }

    const run = await runSubprocess('java', ['-Xmx128m', '-cp', tmpDir, className], stdinData, 3000, tmpDir);
    return {
      ok: run.exitCode === 0 && !run.timedOut,
      language: 'java',
      runtimeAvailable: true,
      executionMode: 'native-sandbox',
      stdout: run.stdout.slice(0, 16000),
      stderr: run.stderr.slice(0, 8000),
      executionTimeMs: compile.elapsedMs + run.elapsedMs,
    };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

export async function executeCode(
  language: string,
  code: string,
  stdinData: string
): Promise<CodeRunResult> {
  switch (language) {
    case 'javascript':
      return runJavaScriptSandboxed(code, stdinData);
    case 'python':
      return runPythonSandboxed(code, stdinData);
    case 'sql':
      return runSqlInMemory(code);
    case 'mongodb':
      return runMongoInMemorySandbox(code);
    case 'java':
      return runJavaIfInstalled(code, stdinData);
    default:
      return {
        ok: false,
        language,
        runtimeAvailable: false,
        executionMode: 'unavailable',
        stdout: '',
        stderr: `Unsupported language: ${language}`,
        executionTimeMs: 0,
      };
  }
}
