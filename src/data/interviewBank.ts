import type { InterviewQuestion } from '../types';

export const INTERVIEW_CATEGORIES = [
  'Core Java Interview',
  'Advanced Java Interview',
  'OOP Interview',
  'Collections Interview',
  'Java 8 Interview',
  'Multithreading Interview',
  'Spring Framework Interview',
  'Spring Boot Interview',
  'REST API Interview',
  'Hibernate and JPA Interview',
  'Spring Security and JWT Interview',
  'Microservices Interview',
  'MongoDB Interview',
  'SQL Interview',
  'Git and Maven Interview',
  'Project-Based Interview',
  'HR Interview',
  'Telephone Interview',
  'Technical Screening Interview',
] as const;

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'cj-1',
    category: 'Core Java Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'What is the difference between == and .equals() in Java?',
    answerEn:
      'The == operator compares memory addresses (references) for objects and actual values for primitives. The .equals() method compares the actual content of two objects when overridden (like in String).',
    explanationGu:
      'Think of == as checking if two variables point to the exact same box in memory. .equals() opens both boxes and checks if the text inside matches.',
    realWorldExample: 'Two identical paper notebooks with "Hello" written inside: == says FALSE (two separate notebooks), .equals() says TRUE (same text).',
    keywords: ['reference comparison', 'content comparison', 'String Pool', 'override'],
    followUpQuestions: ['What if we create strings using `new String("abc")`?', 'Why override hashCode() with equals()?'],
  },
  {
    id: 'cj-2',
    category: 'Core Java Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'Why is String immutable in Java?',
    answerEn:
      'Strings are immutable for three main reasons: String Pool memory optimization, security (passwords, DB URLs, file paths cannot be secretly altered), and thread safety.',
    explanationGu:
      'Once created, a String cannot change. This saves memory in the String Pool, protects sensitive values like URLs, and stays safe across multiple threads.',
    realWorldExample: 'Like printing an official receipt: once printed, you cannot erase it; if changes are needed, you print a new receipt.',
    keywords: ['String Constant Pool', 'security', 'thread-safe', 'caching hashCode'],
    followUpQuestions: ['Difference between StringBuilder and StringBuffer?'],
  },
  {
    id: 'aj-1',
    category: 'Advanced Java Interview',
    difficulty: 'Intermediate',
    frequentFresher: true,
    question: 'Explain the Servlet lifecycle methods.',
    answerEn:
      'A Servlet has three main lifecycle methods managed by the container: init() runs once when created, service() handles every incoming request (delegating to doGet/doPost), and destroy() runs once before shutdown.',
    explanationGu:
      'A Servlet has 3 steps: init() starts it once, service() answers every user request, and destroy() cleans up when the server shuts down.',
    realWorldExample: 'A shopkeeper opens the shop once (init), serves hundreds of customers (service), and locks up at night (destroy).',
    keywords: ['init()', 'service()', 'destroy()', 'Servlet Container'],
    followUpQuestions: ['How does Spring DispatcherServlet relate to Servlets?'],
  },
  {
    id: 'oop-1',
    category: 'OOP Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'Difference between Method Overloading and Method Overriding?',
    answerEn:
      'Overloading happens in the same class with the same method name but different parameters (compile-time polymorphism). Overriding happens between parent and child classes with the exact same method signature (runtime polymorphism).',
    explanationGu:
      'Overloading = same class, same name, different inputs (compile-time). Overriding = parent and child class, exact same signature, child writes new behavior (runtime).',
    realWorldExample: 'Overloading: `pay(card)` vs `pay(upi, pin)`. Overriding: Child overrides `start()` of Vehicle to print "Electric silent start".',
    keywords: ['compile-time', 'runtime', 'parameters', 'inheritance', '@Override'],
    followUpQuestions: ['Can we overload the main() method?', 'Can we override a static or private method?'],
  },
  {
    id: 'oop-2',
    category: 'OOP Interview',
    difficulty: 'Intermediate',
    frequentFresher: true,
    question: 'When should you use an Abstract Class vs an Interface?',
    answerEn:
      'Use an abstract class when closely related classes share common state or fields. Use an interface when unrelated classes need to follow a common contract or when you need multiple inheritance of type.',
    explanationGu:
      'Pick an abstract class to share common fields and base code. Pick an interface to define a strict rulebook (contract) that any class can implement.',
    realWorldExample: 'Abstract class: `Animal` (name, age, sleep()). Interface: `Payable` implemented by `Salary`, `Invoice`, and `Subscription`.',
    keywords: ['contract', 'multiple inheritance', 'state', 'default method'],
    followUpQuestions: ['Can an abstract class have a constructor?'],
  },
  {
    id: 'col-1',
    category: 'Collections Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'Difference between ArrayList and LinkedList?',
    answerEn:
      'ArrayList uses a dynamic array internally, making random reads (`get(index)`) very fast (O(1)). LinkedList uses a doubly linked list, making insertions and deletions at the start or middle faster without shifting elements.',
    explanationGu:
      'Use ArrayList when you mostly read items by index. Use LinkedList when you frequently insert or remove items from the front or middle.',
    realWorldExample: 'ArrayList = numbered seats in a cinema hall. LinkedList = train coaches chained together.',
    keywords: ['dynamic array', 'doubly linked list', 'O(1) get', 'memory'],
    followUpQuestions: ['Which one do you use most in REST APIs?'],
  },
  {
    id: 'col-2',
    category: 'Collections Interview',
    difficulty: 'Intermediate',
    frequentFresher: true,
    question: 'How does HashMap work internally in Java?',
    answerEn:
      'HashMap stores key-value pairs in an array of buckets. It calls hashCode() on the key to calculate a bucket index. If two keys collide in the same bucket, they are stored as a linked list (converting to a balanced Red-Black Tree in Java 8+ when the bucket reaches 8 nodes).',
    explanationGu:
      'HashMap runs hashCode() on a key to pick a bucket slot. If two keys land in the same slot (collision), Java chains them in a list and upgrades to a fast tree once a bucket grows to 8 items.',
    realWorldExample: 'A post office sorting mail into numbered city boxes by pincode.',
    keywords: ['hashCode()', 'equals()', 'bucket', 'collision', 'Red-Black Tree'],
    followUpQuestions: ['Why can HashMap have only one null key?'],
  },
  {
    id: 'j8-1',
    category: 'Java 8 Interview',
    difficulty: 'Intermediate',
    frequentFresher: true,
    question: 'Difference between map() and flatMap() in Stream API?',
    answerEn:
      'map() transforms each element into one new element (one-to-one). flatMap() transforms each element into a stream and flattens all inner streams into one single stream (one-to-many).',
    explanationGu:
      'map() turns 1 item into 1 new item (like uppercasing a name). flatMap() merges nested lists into one single flat list.',
    realWorldExample: 'map(): open each envelope and read letter. flatMap(): empty 5 boxes of apples into one big basket.',
    keywords: ['one-to-one', 'one-to-many', 'flattening', 'Stream'],
    followUpQuestions: ['What is the difference between intermediate and terminal operations?'],
  },
  {
    id: 'mt-1',
    category: 'Multithreading Interview',
    difficulty: 'Intermediate',
    frequentFresher: true,
    question: 'Why should we call start() instead of run() on a Thread?',
    answerEn:
      'Calling start() creates a brand-new OS thread and then invokes run() inside that new thread. Calling run() directly executes it synchronously on the current main thread — no multithreading happens.',
    explanationGu:
      'start() creates a real separate worker thread running in parallel. Calling run() directly just runs like a normal method on the main thread.',
    realWorldExample: 'start() hires a new waiter to serve Table 2. Calling run() makes the manager serve Table 2 alone.',
    keywords: ['new thread', 'call stack', 'main thread', 'concurrency'],
    followUpQuestions: ['Difference between Runnable and Callable?'],
  },
  {
    id: 'sf-1',
    category: 'Spring Framework Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'What is Dependency Injection (DI) and why is constructor injection preferred?',
    answerEn:
      'Dependency Injection means Spring creates and supplies required helper objects instead of a class instantiating them with `new`. Constructor injection is preferred because dependencies are mandatory, can be marked `final`, and are easy to mock in unit tests.',
    explanationGu:
      'Instead of calling `new` everywhere, Spring gives each class the helper objects it needs. Constructor injection is best because dependencies stay immutable (`final`) and easy to test.',
    realWorldExample: 'A chef gets pre-cut vegetables delivered to their station rather than leaving the kitchen to farm them.',
    keywords: ['IoC', 'loose coupling', 'final fields', 'unit testing'],
    followUpQuestions: ['What is the default scope of a Spring Bean?'],
  },
  {
    id: 'sb-1',
    category: 'Spring Boot Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'What is @SpringBootApplication composed of?',
    answerEn:
      '@SpringBootApplication combines three annotations: @SpringBootConfiguration (allows bean config), @EnableAutoConfiguration (automatically configures Tomcat, JPA, etc.), and @ComponentScan (scans packages for beans).',
    explanationGu:
      'It is a shortcut combining 3 annotations: Configuration, Auto-Configuration (sets up common tools automatically), and ComponentScan (finds your beans).',
    realWorldExample: 'Like a single Start button on a car that powers the engine, lights, AC, and dashboard automatically.',
    keywords: ['@Configuration', '@EnableAutoConfiguration', '@ComponentScan'],
    followUpQuestions: ['How does Spring Boot auto-configuration decide what to configure?'],
  },
  {
    id: 'rest-1',
    category: 'REST API Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'Explain the difference between @PathVariable and @RequestParam.',
    answerEn:
      '@PathVariable extracts values directly from the URL path (like /users/42) to identify a specific resource. @RequestParam reads key-value query parameters after ? (like /users?city=Pune&page=0) used for filtering, sorting, or pagination.',
    explanationGu:
      '@PathVariable grabs an ID right inside the URL path (`/users/42` -> 42). @RequestParam reads optional filters after `?` (`?city=Pune`).',
    realWorldExample: 'PathVariable = house number. RequestParam = delivery note like "ring bell twice".',
    keywords: ['URL path', 'query string', 'filtering', 'resource ID'],
    followUpQuestions: ['Difference between 401 Unauthorized and 403 Forbidden?'],
  },
  {
    id: 'jpa-1',
    category: 'Hibernate and JPA Interview',
    difficulty: 'Intermediate',
    frequentFresher: true,
    question: 'What is the N+1 query problem in Hibernate and how do you solve it?',
    answerEn:
      'The N+1 problem occurs when 1 query fetches N parent records, and then Hibernate executes N extra queries to fetch each parent’s lazy child collection. It can be solved using JOIN FETCH in JPQL, @EntityGraph, or batch fetching.',
    explanationGu:
      'One query loads 100 orders, then Hibernate accidentally runs 100 extra queries to load each order’s items (101 queries total!). Fix it with `JOIN FETCH` or `@EntityGraph`.',
    realWorldExample: 'Making 10 separate trips to the grocery store for 10 items instead of bringing everything in 1 trip.',
    keywords: ['lazy loading', 'JOIN FETCH', '@EntityGraph', 'performance'],
    followUpQuestions: ['Difference between FetchType.LAZY and FetchType.EAGER?'],
  },
  {
    id: 'sec-1',
    category: 'Spring Security and JWT Interview',
    difficulty: 'Intermediate',
    frequentFresher: true,
    question: 'How does JWT authentication work in Spring Boot?',
    answerEn:
      'After verifying username and BCrypt password at login, the server generates a signed JWT containing user ID and roles. On subsequent requests, the client sends it in the Authorization Bearer header. A Spring Security filter validates the signature and expiry without needing a server session.',
    explanationGu:
      'At login, the server hands out a signed digital pass (JWT). On every future request, the client shows that pass in the Bearer header so the server verifies it immediately without storing a session.',
    realWorldExample: 'Like a stamped movie ticket: security checks the stamp at the door without calling the ticket counter every time.',
    keywords: ['Header.Payload.Signature', 'stateless', 'Bearer token', 'BCrypt'],
    followUpQuestions: ['Why should we never store plaintext passwords?'],
  },
  {
    id: 'ms-1',
    category: 'Microservices Interview',
    difficulty: 'Intermediate',
    frequentFresher: true,
    question: 'Why do microservices need an API Gateway?',
    answerEn:
      'An API Gateway provides a single entry point for all client requests. Instead of clients knowing 20 microservice URLs, the Gateway handles routing, JWT authentication, rate limiting, CORS, and logging centrally.',
    explanationGu:
      'Instead of making frontend apps remember 20 separate service URLs, the API Gateway acts as one front desk that checks security and routes every request to the right service.',
    realWorldExample: 'A hospital reception desk directing patients to the right doctor room.',
    keywords: ['single entry point', 'routing', 'rate limiting', 'auth'],
    followUpQuestions: ['What is the difference between API Gateway and Load Balancer?'],
  },
  {
    id: 'mdb-1',
    category: 'MongoDB Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'When would you choose MongoDB over MySQL/PostgreSQL?',
    answerEn:
      'Choose MongoDB when data has flexible or fast-changing structures (like product catalogs, logs, or chat messages) and you want high read/write scalability. Choose SQL databases for strict relationships and complex financial transactions.',
    explanationGu:
      'Use MongoDB when documents vary in structure (like product listings or logs). Use SQL databases when strict tables, joins, and financial ACID transactions matter most.',
    realWorldExample: 'SQL = neat Excel sheet. MongoDB = folder of flexible JSON profile cards.',
    keywords: ['schema-less', 'BSON', 'horizontal scaling', 'ACID'],
    followUpQuestions: ['What is the difference between embedding and referencing documents?'],
  },
  {
    id: 'sql-1',
    category: 'SQL Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'Difference between DELETE, TRUNCATE, and DROP?',
    answerEn:
      'DELETE removes specific rows using WHERE and can be rolled back. TRUNCATE removes all rows quickly without WHERE and keeps the table structure. DROP deletes the entire table structure and data permanently.',
    explanationGu:
      'DELETE removes selected rows (can undo). TRUNCATE wipes all rows while keeping the empty table. DROP removes the entire table itself.',
    realWorldExample: 'DELETE = erase 2 lines on a whiteboard. TRUNCATE = wipe the whole board. DROP = throw away the whiteboard.',
    keywords: ['DML', 'DDL', 'rollback', 'WHERE clause'],
    followUpQuestions: ['Difference between WHERE and HAVING?'],
  },
  {
    id: 'gm-1',
    category: 'Git and Maven Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'Difference between `git fetch` and `git pull`?',
    answerEn:
      '`git fetch` downloads the latest changes from remote without modifying your local working branch. `git pull` does both `git fetch` and `git merge` into your current branch automatically.',
    explanationGu:
      'git fetch safely downloads remote updates for preview without touching your files. git pull downloads and immediately merges them into your branch.',
    realWorldExample: 'fetch = check if new mail arrived. pull = open and place the new letters on your desk.',
    keywords: ['remote', 'merge', 'branch', 'workflow'],
    followUpQuestions: ['What does `mvn clean install` do?'],
  },
  {
    id: 'proj-1',
    category: 'Project-Based Interview',
    difficulty: 'Intermediate',
    frequentFresher: true,
    question: 'Explain your main Spring Boot project architecture in 60 seconds.',
    answerEn:
      'Start with the real problem your project solves, mention your tech stack (Java, Spring Boot, JPA, MySQL/MongoDB, JWT), explain the layered flow (Controller -> Service -> Repository -> DB), and finish with one real challenge you solved (like validation or global exception handling).',
    explanationGu:
      'Follow 4 clean steps: 1) Problem solved, 2) Tech stack, 3) Request flow (Controller -> Service -> Repository), 4) One real challenge or bug you fixed.',
    realWorldExample: 'Example: E-Commerce Backend where users browse products, place orders via REST APIs, and authenticate with JWT.',
    keywords: ['problem statement', 'layered architecture', 'DTO', 'challenge solved'],
    followUpQuestions: ['How did you handle exceptions in your project?', 'Why did you pick this database?'],
  },
  {
    id: 'hr-1',
    category: 'HR Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'Tell me about yourself (for a BCA fresher targeting Java Backend roles).',
    answerEn:
      'Thank you for the opportunity. I am a recent BCA graduate with a strong interest in Java backend development. I have built foundational skills in Core Java, OOP, SQL, Spring Boot, and REST APIs. I practice coding daily and enjoy understanding how backend systems work. I am eager to start my career in a learning-focused MNC where I can contribute and grow.',
    explanationGu:
      'Keep it crisp (45-60 seconds): 1) Education (BCA), 2) Core skills (Java, Spring Boot, SQL), 3) Daily practice or project, 4) Excitement to learn and contribute.',
    realWorldExample: 'Do not read your entire resume line by line — share a crisp 4-sentence story.',
    keywords: ['BCA graduate', 'Core Java', 'Spring Boot', 'eager to learn'],
    followUpQuestions: ['What is your biggest strength and weakness?'],
  },
  {
    id: 'tel-1',
    category: 'Telephone Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'Are you comfortable relocating or working in rotational shifts if required?',
    answerEn:
      'Yes, as a fresher starting my career in Java backend development, I am flexible and comfortable relocating to learn from experienced teams and contribute to the project.',
    explanationGu:
      'Stay polite, honest, and positive. If relocation is fine, say yes clearly; if you have a real constraint, state it calmly.',
    realWorldExample: 'Speak slowly, clearly, and keep a notebook with your resume beside you during phone calls.',
    keywords: ['flexibility', 'notice period', 'relocation', 'clear tone'],
    followUpQuestions: ['What are your salary expectations as a fresher?'],
  },
  {
    id: 'ts-1',
    category: 'Technical Screening Interview',
    difficulty: 'Basic',
    frequentFresher: true,
    question: 'What happens in memory when you write `String s = new String("hello");`?',
    answerEn:
      'First, if "hello" does not exist in the String Constant Pool, one literal object is created there. Second, the `new` keyword always creates a separate String object inside the regular Heap memory, and `s` references the heap object.',
    explanationGu:
      'Java puts "hello" into the String Pool if missing, then `new` forces a brand-new separate object in Heap memory. Variable `s` points to that Heap object.',
    realWorldExample: 'That is why `new String("a") == new String("a")` returns `false` while `.equals()` returns `true`.',
    keywords: ['heap', 'String Constant Pool', 'reference', 'two objects'],
    followUpQuestions: ['What does `s.intern()` do?'],
  },
];
