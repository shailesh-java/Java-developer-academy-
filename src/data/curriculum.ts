import type { CurriculumSubject, CurriculumTopic, TopicLessonContent } from '../types';

function slug(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

function makeTopics(
  subjectId: string,
  specs: Array<{
    title: string;
    level?: 'Beginner' | 'Intermediate' | 'Advanced';
    minutes?: number;
    summary: string;
    preloaded?: TopicLessonContent;
  }>
): CurriculumTopic[] {
  return specs.map((spec) => ({
    id: `${subjectId}-${slug(spec.title)}`,
    subjectId,
    title: spec.title,
    level: spec.level ?? 'Beginner',
    estimatedMinutes: spec.minutes ?? 25,
    summary: spec.summary,
    preloaded: spec.preloaded,
  }));
}

const INTRO_TO_JAVA_LESSON: TopicLessonContent = {
  definition:
    'Java is a simple, secure, object-oriented programming language used to build websites, mobile apps, banking software, and enterprise backend servers.',
  whyUsed:
    'Companies use Java because once you write a Java program, it can run on Windows, Linux, or macOS without rewriting it ("Write Once, Run Anywhere"). It is also very stable and safe for handling millions of users.',
  howItWorks:
    'You write human-readable code in a `.java` file. The Java Compiler (`javac`) translates it into bytecode (`.class` file). Then the JVM (Java Virtual Machine) reads that bytecode and runs it on any computer.',
  whereUsedInProjects:
    'Bank transaction systems, IRCTC/booking backends, e-commerce order services, Android apps, and REST APIs built with Spring Boot at MNCs like TCS, Infosys, Wipro, Accenture, and Amazon.',
  gujaratiExplanation:
    'In simple words: Java is a very popular language to talk to computers. Just like an English letter can be read in almost any country, once you write a Java program it runs on Windows, Mac, or Linux. Because Java is reliable and secure, major banks and MNCs rely on it for their backend systems.',
  simpleEnglishExplanation:
    'Think of Java as a universal language for backend servers. You write your instructions once, compile them into bytecode, and any computer with Java installed can run your program reliably and securely.',
  syntax: `public class ClassName {
    public static void main(String[] args) {
        System.out.println("Message");
    }
}`,
  codeExample: `public class HelloWorld {
    public static void main(String[] args) {
        String name = "Future Java Developer";
        int year = 2026;
        System.out.println("Hello, " + name + "!");
        System.out.println("Target MNC Placement Year: " + year);
    }
}`,
  expectedOutput: `Hello, Future Java Developer!
Target MNC Placement Year: 2026`,
  lineByLineExplanation: [
    { line: 'public class HelloWorld {', explanation: 'Declares a class. Every Java program must live inside a class.' },
    { line: 'public static void main(String[] args) {', explanation: 'The entry door of the program. JVM starts running code here.' },
    { line: 'String name = "Future Java Developer";', explanation: 'Stores text inside a variable named "name".' },
    { line: 'int year = 2026;', explanation: 'Stores a whole number (2026) inside a variable named "year".' },
    { line: 'System.out.println(...);', explanation: 'Prints the text on the console screen.' },
  ],
  realLifeExample:
    'Just like students using one common English textbook can study in any city, Java bytecode runs on any computer that has a JVM installed.',
  commonMistakes: [
    'File name and public class name must match exactly (HelloWorld.java for public class HelloWorld).',
    'Forgetting the semicolon (;) at the end of a statement.',
    'Typing `string` instead of `String` (Java is case-sensitive).',
  ],
  interviewQuestions: [
    {
      question: 'Why is Java called platform independent?',
      answerEn:
        'Java is platform independent because its compiler converts source code into bytecode, which can run on any operating system that has a JVM installed.',
      explanationGu:
        'Java compiles source code into bytecode, which can run on any OS that has a JVM installed.',
    },
    {
      question: 'What is the entry point of a Java program?',
      answerEn: 'The main method (`public static void main(String[] args)`) is the entry point where JVM starts executing the program.',
      explanationGu:
        'Think of main() as the front door of the program. The JVM looks for this method first to begin running your code.',
    },
  ],
  revisionNotes: [
    'Java = Write Once, Run Anywhere (WORA).',
    'Source (.java) -> javac -> Bytecode (.class) -> JVM -> Output.',
    'Java is case-sensitive and strongly typed.',
  ],
  practiceTask:
    'Write a Java class named `MyProfile` that prints your name, graduation degree (BCA), target role (Java Backend Developer), and your favorite subject on separate lines.',
  quiz: [
    {
      question: 'Which tool converts Java source code (.java) into bytecode (.class)?',
      options: ['JVM', 'javac (Java Compiler)', 'HTML Browser', 'MySQL'],
      correctIndex: 1,
      explanationGu: 'javac is the Java Compiler. It converts your .java file into a .class bytecode file.',
    },
    {
      question: 'Which method does the JVM call first to start a Java program?',
      options: ['start()', 'run()', 'main(String[] args)', 'begin()'],
      correctIndex: 2,
      explanationGu: 'The JVM always starts execution from public static void main(String[] args).',
    },
  ],
};

const JDK_JRE_JVM_LESSON: TopicLessonContent = {
  definition:
    'JVM runs Java bytecode, JRE provides JVM plus libraries needed to run Java programs, and JDK includes JRE plus tools (like javac) needed to write and compile Java code.',
  whyUsed:
    'Developers need JDK to build software. Servers or users who only want to run an already-built Java program only need JRE (or JVM inside a runtime image).',
  howItWorks:
    'Inside JDK sits JRE. Inside JRE sits JVM. When you write code, JDK compiles it. When you run it, JRE supplies built-in libraries (like String, ArrayList) and JVM executes the bytecode.',
  whereUsedInProjects:
    'Every developer laptop installs JDK (e.g., JDK 17 or JDK 21) to build Spring Boot apps, while production Docker containers use lightweight JRE/JDK images to run the JAR file.',
  gujaratiExplanation:
    'Picture three boxes nested inside each other. At the very center is JVM (the engine that runs bytecode). Around it is JRE (JVM plus ready-made Java libraries to run apps). The largest box is JDK (JRE plus compiler tools like javac so developers can write and compile code).',
  simpleEnglishExplanation:
    'JDK = JRE + Development Tools (javac, debugger). JRE = JVM + Core Java Libraries. JVM = Engine that executes bytecode.',
  syntax: `JDK (Development Kit)
 └── JRE (Runtime Environment)
      ├── JVM (Virtual Machine)
      └── Standard Libraries (java.lang, java.util)`,
  codeExample: `public class JavaVersionCheck {
    public static void main(String[] args) {
        System.out.println("Java Version: " + System.getProperty("java.version"));
        System.out.println("JVM Name: " + System.getProperty("java.vm.name"));
        System.out.println("Java Home: " + System.getProperty("java.home"));
    }
}`,
  expectedOutput: `Java Version: 21.0.5
JVM Name: OpenJDK 64-Bit Server VM
Java Home: /usr/lib/jvm/java-21-openjdk`,
  lineByLineExplanation: [
    { line: 'System.getProperty("java.version")', explanation: 'Prints which Java version is currently running.' },
    { line: 'System.getProperty("java.vm.name")', explanation: 'Prints the name of the JVM engine.' },
    { line: 'System.getProperty("java.home")', explanation: 'Shows the folder path where JDK/JRE is installed.' },
  ],
  realLifeExample:
    'Think of a kitchen: the gas stove is JVM (cooks the food). Stove plus pots and spices is JRE (enough to reheat and serve). The entire kitchen with knives, tools, and recipe books is JDK (for creating new dishes).',
  commonMistakes: [
    'Saying JVM is platform independent — JVM itself is platform DEPENDENT (Windows JVM differs from Linux JVM). Bytecode is platform independent!',
    'Installing only JRE and wondering why `javac` command is not found.',
  ],
  interviewQuestions: [
    {
      question: 'Is JVM platform independent or dependent?',
      answerEn:
        'JVM is platform dependent because there is a separate JVM implementation for Windows, Linux, and macOS. However, Java bytecode is platform independent.',
      explanationGu:
        'Each OS needs its own JVM build, so JVM is platform dependent — only the compiled bytecode is platform independent.',
    },
    {
      question: 'What is the difference between JDK, JRE, and JVM?',
      answerEn:
        'JVM executes bytecode, JRE combines JVM with core libraries to run Java apps, and JDK includes JRE plus development tools like the compiler and debugger.',
      explanationGu:
        'Remember: JVM runs code, JRE runs apps (JVM + libraries), and JDK builds apps (JRE + compiler/tools).',
    },
  ],
  revisionNotes: [
    'JDK ⊃ JRE ⊃ JVM.',
    'JVM is platform dependent; bytecode is platform independent.',
    'Use LTS versions (JDK 17 or JDK 21) for Spring Boot projects.',
  ],
  practiceTask:
    'Draw JDK -> JRE -> JVM circles in your notebook and write one line explaining each in your own English words.',
  quiz: [
    {
      question: 'Which package do you need to install to compile and build Java programs?',
      options: ['Only JVM', 'Only JRE', 'JDK', 'Maven only'],
      correctIndex: 2,
      explanationGu: 'You need the JDK because it contains javac (the compiler) along with the JRE and JVM.',
    },
    {
      question: 'True or False: JVM is platform independent.',
      options: ['True', 'False — JVM is platform dependent'],
      correctIndex: 1,
      explanationGu: 'Windows, Linux, and macOS each have their own JVM, so JVM is platform dependent.',
    },
  ],
};

const OOP_LESSON: TopicLessonContent = {
  definition:
    'Object-Oriented Programming (OOP) organizes code around real-world objects that combine data (variables) and behavior (methods). Its 4 pillars are Encapsulation, Inheritance, Polymorphism, and Abstraction.',
  whyUsed:
    'Without OOP, big backend projects become messy and hard to change. OOP makes code reusable, clean, easy to test, and easy for teams to maintain.',
  howItWorks:
    'You define a blueprint (Class) with fields and methods, then create real instances (Objects) using the `new` keyword. The 4 pillars govern how classes protect data, share code, override behavior, and hide complexity.',
  whereUsedInProjects:
    'Every Spring Boot service uses OOP: Entities represent database rows, Services encapsulate business logic, Repositories implement interfaces (Abstraction), and Spring injects subtypes (Polymorphism).',
  gujaratiExplanation:
    'Think of OOP as writing code the way the real world works. It stands on 4 simple pillars:\n1. Encapsulation = Keep data private inside a safe capsule (use getters/setters).\n2. Inheritance = A child class reuses traits from a parent class (extends).\n3. Polymorphism = One name, multiple behaviors (overloading and overriding).\n4. Abstraction = Show only the simple buttons and hide complex internal wires (like an ATM).',
  simpleEnglishExplanation:
    'OOP structures backend software into reusable classes and objects using 4 principles: Encapsulation (protecting data), Inheritance (reusing code), Polymorphism (one interface, many forms), and Abstraction (hiding internal details).',
  syntax: `class BankAccount {
    private double balance; // Encapsulation
    public void deposit(double amount) {
        if (amount > 0) balance += amount;
    }
    public double getBalance() {
        return balance;
    }
}`,
  codeExample: `interface Payment {
    void pay(double amount); // Abstraction
}

class UpiPayment implements Payment {
    public void pay(double amount) {
        System.out.println("Paid Rs." + amount + " via UPI");
    }
}

class CardPayment implements Payment {
    public void pay(double amount) {
        System.out.println("Paid Rs." + amount + " via Card");
    }
}

public class OopDemo {
    public static void main(String[] args) {
        Payment p1 = new UpiPayment();  // Polymorphism
        Payment p2 = new CardPayment();
        p1.pay(500);
        p2.pay(1200);
    }
}`,
  expectedOutput: `Paid Rs.500.0 via UPI
Paid Rs.1200.0 via Card`,
  lineByLineExplanation: [
    { line: 'interface Payment { void pay(double amount); }', explanation: 'Abstraction: defines the rule that every Payment must have a pay() method.' },
    { line: 'class UpiPayment implements Payment', explanation: 'Provides the concrete UPI payment logic.' },
    { line: 'Payment p1 = new UpiPayment();', explanation: 'Polymorphism: reference type is Payment, actual object is UpiPayment.' },
    { line: 'p1.pay(500);', explanation: 'At runtime, Java calls the pay() method from UpiPayment.' },
  ],
  realLifeExample:
    'Look at a smartphone: you press the camera icon (Abstraction), circuits stay protected inside the case (Encapsulation), new models reuse features from older models (Inheritance), and the power button acts differently on tap vs long-press (Polymorphism).',
  commonMistakes: [
    'Making all fields `public` instead of `private` (breaks encapsulation).',
    'Using inheritance just to share one utility method instead of composition.',
    'Confusing method overloading (compile-time) with method overriding (runtime).',
  ],
  interviewQuestions: [
    {
      question: 'Explain the 4 pillars of OOP with a real-life example.',
      answerEn:
        'The 4 pillars are Encapsulation (wrapping data safely like a bank account balance with private fields), Inheritance (child class reusing parent properties), Polymorphism (one method behaving differently like a Pay button supporting UPI or Card), and Abstraction (hiding internal complexity like an ATM machine).',
      explanationGu:
        'Encapsulation protects data, Inheritance reuses code, Polymorphism gives one name many forms, and Abstraction hides internal complexity.',
    },
  ],
  revisionNotes: [
    'Encapsulation = private fields + public getters/setters.',
    'Inheritance = extends (IS-A relationship).',
    'Polymorphism = Overloading (compile-time) + Overriding (runtime).',
    'Abstraction = abstract class (0-100%) + interface.',
  ],
  practiceTask:
    'Create an interface `Notification` with method `send(String msg)`. Implement `EmailNotification` and `SmsNotification`, then call both using a `Notification` reference in `main()`.',
  quiz: [
    {
      question: 'Which OOP pillar hides internal implementation details and shows only essential features?',
      options: ['Inheritance', 'Abstraction', 'Compilation', 'Serialization'],
      correctIndex: 1,
      explanationGu: 'Abstraction hides messy internal logic and exposes only what the caller needs.',
    },
    {
      question: 'Making variables private and providing public getters/setters is an example of:',
      options: ['Encapsulation', 'Overloading', 'Threading', 'Casting'],
      correctIndex: 0,
      explanationGu: 'Keeping fields private and guarding them behind public methods is Encapsulation.',
    },
  ],
};

const REST_API_LESSON: TopicLessonContent = {
  definition:
    'A REST API is a standard way for a frontend (web/mobile app) to talk to a backend server over HTTP using clean URLs and JSON data.',
  whyUsed:
    'One single Spring Boot REST API can serve a React website, an Android app, and an iOS app at the same time using standard HTTP verbs.',
  howItWorks:
    'The client sends an HTTP request (GET to read, POST to create, PUT/PATCH to update, DELETE to remove) to a URL like `/api/users`. Spring Boot processes it and returns JSON along with a status code (200 OK, 201 Created, 404 Not Found).',
  whereUsedInProjects:
    'Almost every modern company backend: login APIs, shopping cart APIs, payment APIs, student portals, and microservice communication.',
  gujaratiExplanation:
    'Think of a REST API like a waiter in a restaurant. As a customer (frontend app), you never walk into the kitchen (database). You give orders to the waiter (REST API): GET to read the menu, POST to place a new order, PUT/PATCH to update it, and DELETE to cancel it. The waiter brings back JSON data.',
  simpleEnglishExplanation:
    'REST API acts like a waiter between the frontend app and the database. Clients send HTTP requests (GET, POST, PUT, DELETE) and the server sends back structured JSON responses with status codes.',
  syntax: `@RestController
@RequestMapping("/api/students")
public class StudentController {
    @GetMapping("/{id}")
    public ResponseEntity<StudentDto> getById(@PathVariable Long id) { ... }
}`,
  codeExample: `@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public List<TaskDto> getAllTasks() {
        return taskService.findAll();
    }

    @PostMapping
    public ResponseEntity<TaskDto> createTask(@Valid @RequestBody TaskDto dto) {
        TaskDto saved = taskService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(@PathVariable Long id) {
        taskService.delete(id);
        return ResponseEntity.noContent().build();
    }
}`,
  expectedOutput: `POST /api/tasks -> HTTP 201 Created
{ "id": 1, "title": "Learn Spring Boot", "completed": false }`,
  lineByLineExplanation: [
    { line: '@RestController', explanation: 'Tells Spring this class handles web requests and returns JSON data.' },
    { line: '@RequestMapping("/api/tasks")', explanation: 'Every endpoint inside this class starts with /api/tasks.' },
    { line: '@GetMapping', explanation: 'Handles HTTP GET to return all tasks.' },
    { line: '@PostMapping + @RequestBody', explanation: 'Reads incoming JSON and creates a new task.' },
    { line: 'HttpStatus.CREATED (201)', explanation: 'Proper REST convention when creating a new record.' },
  ],
  realLifeExample:
    'When you open a food delivery app, it sends GET /api/restaurants. When you place an order, it sends POST /api/orders.',
  commonMistakes: [
    'Using verbs in URLs like `/getAllUsers` instead of nouns like `GET /api/users`.',
    'Returning HTTP 200 OK even when a resource is missing (should return 404 Not Found).',
    'Exposing Entity classes directly instead of DTOs.',
  ],
  interviewQuestions: [
    {
      question: 'What is the difference between PUT and PATCH?',
      answerEn:
        'PUT replaces the entire resource with the new payload, whereas PATCH updates only the specific fields sent in the request.',
      explanationGu:
        'Use PUT to replace a full object and PATCH to update just one or two fields (like only a phone number).',
    },
    {
      question: 'What do HTTP status codes 200, 201, 400, 401, 403, 404, and 500 mean?',
      answerEn:
        '200 OK, 201 Created, 400 Bad Request, 401 Unauthorized (not logged in), 403 Forbidden (no permission), 404 Not Found, and 500 Internal Server Error.',
      explanationGu:
        'Quick memory guide: 2xx = success, 4xx = client error (bad input, auth, missing), 5xx = server crash/error.',
    },
  ],
  revisionNotes: [
    'GET (read), POST (create), PUT (full update), PATCH (partial update), DELETE (remove).',
    'Always use plural nouns for endpoints: /api/employees.',
    'Use DTOs + @Valid + proper HTTP status codes.',
  ],
  practiceTask:
    'Design 5 REST API endpoints for a Library Book Management system (list books, get one book, add book, update price, delete book) with HTTP method and expected status code.',
  quiz: [
    {
      question: 'Which HTTP status code is best when a new record is created via POST?',
      options: ['200 OK', '201 Created', '404 Not Found', '500 Server Error'],
      correctIndex: 1,
      explanationGu: 'Returning 201 Created clearly tells the client a new resource was saved.',
    },
    {
      question: 'Which HTTP method is used to update only one field (partial update)?',
      options: ['GET', 'DELETE', 'PATCH', 'POST'],
      correctIndex: 2,
      explanationGu: 'PATCH is made for partial updates when you only send changed fields.',
    },
  ],
};

export const CURRICULUM: CurriculumSubject[] = [
  {
    id: 'core-java',
    title: 'Core Java',
    shortTitle: 'Core Java',
    description: 'Build rock-solid Java fundamentals from zero: syntax, OOP, Collections, Java 8, Multithreading, and JVM internals.',
    topics: makeTopics('core-java', [
      { title: 'Introduction to Java', level: 'Beginner', minutes: 20, summary: 'What Java is, why MNCs use it, and your first Hello World program.', preloaded: INTRO_TO_JAVA_LESSON },
      { title: 'JDK, JRE and JVM', level: 'Beginner', minutes: 20, summary: 'Understand the 3 core Java components and platform independence.', preloaded: JDK_JRE_JVM_LESSON },
      { title: 'Java Installation and Setup', level: 'Beginner', minutes: 15, summary: 'Install JDK 21, configure JAVA_HOME/PATH, and run your first file.' },
      { title: 'Variables and Data Types', level: 'Beginner', minutes: 25, summary: 'Primitive vs reference types, int, double, boolean, char, and memory boxes.' },
      { title: 'Operators', level: 'Beginner', minutes: 20, summary: 'Arithmetic, relational, logical, assignment, and ternary operators.' },
      { title: 'Conditional Statements', level: 'Beginner', minutes: 20, summary: 'Make decisions using if, else-if, else, and switch.' },
      { title: 'Loops', level: 'Beginner', minutes: 25, summary: 'Repeat tasks with for, while, do-while, enhanced for, break, and continue.' },
      { title: 'Arrays', level: 'Beginner', minutes: 30, summary: 'Store multiple same-type values in 1D and 2D arrays.' },
      { title: 'Strings', level: 'Beginner', minutes: 30, summary: 'String immutability, String Constant Pool, == vs equals(), and key methods.' },
      { title: 'Methods', level: 'Beginner', minutes: 25, summary: 'Write reusable code blocks with parameters, return types, and overloading.' },
      { title: 'Classes and Objects', level: 'Beginner', minutes: 25, summary: 'Blueprints vs real-world instances in heap memory.' },
      { title: 'Constructors', level: 'Beginner', minutes: 25, summary: 'Default, parameterized, copy constructors, and constructor chaining.' },
      { title: 'OOP Concepts', level: 'Beginner', minutes: 35, summary: 'Master the 4 pillars of OOP with real-life examples and clean Java code.', preloaded: OOP_LESSON },
      { title: 'Inheritance', level: 'Beginner', minutes: 25, summary: 'IS-A relationships, extends, super keyword, and why multiple class inheritance is disallowed.' },
      { title: 'Polymorphism', level: 'Intermediate', minutes: 30, summary: 'Compile-time overloading vs runtime overriding and dynamic method dispatch.' },
      { title: 'Encapsulation', level: 'Beginner', minutes: 20, summary: 'Protect object state with private fields, validation, getters, and setters.' },
      { title: 'Abstraction', level: 'Intermediate', minutes: 25, summary: 'Hide implementation details using abstract classes and interfaces.' },
      { title: 'Interfaces', level: 'Intermediate', minutes: 25, summary: 'Contracts, default/static methods (Java 8), and multiple inheritance via interfaces.' },
      { title: 'Abstract Classes', level: 'Intermediate', minutes: 25, summary: 'When to choose abstract classes vs interfaces in backend projects.' },
      { title: 'Packages', level: 'Beginner', minutes: 15, summary: 'Organize classes into folders and import cleanly.' },
      { title: 'Access Modifiers', level: 'Beginner', minutes: 20, summary: 'public, protected, default, and private visibility rules.' },
      { title: 'Static Keyword', level: 'Beginner', minutes: 20, summary: 'Static variables, methods, blocks, and memory sharing.' },
      { title: 'Final Keyword', level: 'Beginner', minutes: 20, summary: 'Prevent changes to variables, method overrides, and subclassing.' },
      { title: 'Exception Handling', level: 'Intermediate', minutes: 35, summary: 'Checked vs unchecked exceptions, try-catch-finally, throw, throws, and custom exceptions.' },
      { title: 'Collections Framework', level: 'Intermediate', minutes: 35, summary: 'Architecture of Collection, Iterable, List, Set, Queue, and Map.' },
      { title: 'List, Set and Map', level: 'Intermediate', minutes: 40, summary: 'ArrayList vs LinkedList, HashSet vs TreeSet, and how HashMap works internally.' },
      { title: 'Generics', level: 'Intermediate', minutes: 25, summary: 'Type safety at compile time, generic classes/methods, and wildcards.' },
      { title: 'Wrapper Classes', level: 'Beginner', minutes: 20, summary: 'Integer, Double, Boolean, autoboxing, unboxing, and caching.' },
      { title: 'StringBuilder and StringBuffer', level: 'Intermediate', minutes: 20, summary: 'Mutable strings, performance, and thread safety differences.' },
      { title: 'Java 8 Features', level: 'Intermediate', minutes: 25, summary: 'Overview of modern Java functional style introduced in Java 8.' },
      { title: 'Lambda Expressions', level: 'Intermediate', minutes: 30, summary: 'Write concise anonymous functions for cleaner backend code.' },
      { title: 'Stream API', level: 'Intermediate', minutes: 40, summary: 'filter, map, flatMap, reduce, collect, groupingBy — top fresher interview topic!' },
      { title: 'Functional Interfaces', level: 'Intermediate', minutes: 25, summary: 'Predicate, Function, Consumer, Supplier, and @FunctionalInterface.' },
      { title: 'Optional', level: 'Intermediate', minutes: 20, summary: 'Avoid NullPointerException cleanly with Optional.ofNullable, orElse, and map.' },
      { title: 'Date and Time API', level: 'Intermediate', minutes: 20, summary: 'LocalDate, LocalTime, LocalDateTime, ZonedDateTime, and DateTimeFormatter.' },
      { title: 'Multithreading', level: 'Advanced', minutes: 40, summary: 'Thread lifecycle, Runnable vs Callable, start() vs run(), sleep, join.' },
      { title: 'Synchronization', level: 'Advanced', minutes: 30, summary: 'Race conditions, synchronized blocks, locks, and deadlock prevention.' },
      { title: 'Executor Framework', level: 'Advanced', minutes: 30, summary: 'Thread pools, ExecutorService, Future, and CompletableFuture basics.' },
      { title: 'JVM Memory Management', level: 'Advanced', minutes: 35, summary: 'Heap, Stack, Metaspace, String Pool, and OutOfMemoryError vs StackOverflowError.' },
      { title: 'Garbage Collection', level: 'Advanced', minutes: 30, summary: 'How JVM automatically frees unused objects (Young/Old Gen, G1GC).' },
      { title: 'Serialization', level: 'Intermediate', minutes: 20, summary: 'Convert objects to byte streams, Serializable, transient, and serialVersionUID.' },
      { title: 'File Handling', level: 'Intermediate', minutes: 25, summary: 'Read/write files using java.io and modern java.nio.file.Files.' },
      { title: 'JDBC', level: 'Intermediate', minutes: 35, summary: 'Connect Java to MySQL/PostgreSQL, PreparedStatement, and SQL injection safety.' },
      { title: 'Reflection API', level: 'Advanced', minutes: 25, summary: 'Inspect classes/annotations at runtime — how Spring Boot works under the hood.' },
    ]),
  },
  {
    id: 'advanced-java',
    title: 'Advanced Java',
    shortTitle: 'Advanced Java',
    description: 'Understand how Java web servers worked before Spring Boot so you appreciate what Spring automates.',
    topics: makeTopics('advanced-java', [
      { title: 'Servlets', level: 'Intermediate', minutes: 30, summary: 'Servlet lifecycle (init, service, destroy), HttpServlet, and request handling.' },
      { title: 'JSP', level: 'Intermediate', minutes: 25, summary: 'Server-side view rendering and why modern apps prefer REST APIs + React.' },
      { title: 'JDBC Advanced Concepts', level: 'Intermediate', minutes: 30, summary: 'Batch processing, transactions (commit/rollback), and ResultSetMetaData.' },
      { title: 'Session Management', level: 'Intermediate', minutes: 25, summary: 'Cookies, HttpSession, URL rewriting, and stateful vs stateless auth.' },
      { title: 'Filters', level: 'Intermediate', minutes: 20, summary: 'Intercept requests before servlets for logging, CORS, and authentication.' },
      { title: 'Listeners', level: 'Intermediate', minutes: 20, summary: 'React to servlet context and session lifecycle events.' },
      { title: 'MVC Architecture', level: 'Intermediate', minutes: 25, summary: 'Model-View-Controller separation of concerns in Java web apps.' },
      { title: 'Connection Pooling', level: 'Intermediate', minutes: 25, summary: 'Why creating new DB connections is slow and how HikariCP solves it.' },
    ]),
  },
  {
    id: 'spring-framework',
    title: 'Spring Framework',
    shortTitle: 'Spring',
    description: 'Learn Inversion of Control, Dependency Injection, Beans, AOP, and how Spring manages objects automatically.',
    topics: makeTopics('spring-framework', [
      { title: 'Spring Introduction', level: 'Beginner', minutes: 20, summary: 'Why Spring changed enterprise Java development.' },
      { title: 'IoC (Inversion of Control)', level: 'Intermediate', minutes: 25, summary: 'Let Spring create and wire your objects instead of using `new` everywhere.' },
      { title: 'Dependency Injection', level: 'Intermediate', minutes: 30, summary: 'Constructor vs Setter vs Field injection (and why constructor wins).' },
      { title: 'Spring Beans', level: 'Intermediate', minutes: 25, summary: 'Bean scopes: singleton, prototype, request, and session.' },
      { title: 'Bean Lifecycle', level: 'Intermediate', minutes: 25, summary: 'Instantiation, dependency population, @PostConstruct, ready, and @PreDestroy.' },
      { title: 'Application Context', level: 'Intermediate', minutes: 20, summary: 'BeanFactory vs ApplicationContext container.' },
      { title: 'Spring Annotations', level: 'Intermediate', minutes: 30, summary: '@Component, @Service, @Repository, @Controller, @Autowired, @Qualifier.' },
      { title: 'Component Scanning', level: 'Intermediate', minutes: 15, summary: 'How Spring discovers your annotated classes automatically.' },
      { title: 'Spring Configuration', level: 'Intermediate', minutes: 25, summary: 'Java-based config using @Configuration and @Bean.' },
      { title: 'Spring AOP', level: 'Advanced', minutes: 30, summary: 'Cross-cutting concerns like logging and @Transactional using proxies.' },
    ]),
  },
  {
    id: 'spring-boot',
    title: 'Spring Boot',
    shortTitle: 'Spring Boot',
    description: 'Master production Java backend development: REST APIs, JPA/Hibernate, Validation, Security, JWT, and Testing.',
    topics: makeTopics('spring-boot', [
      { title: 'Spring Boot Introduction', level: 'Beginner', minutes: 20, summary: 'Auto-configuration, embedded Tomcat, and rapid microservice setup.' },
      { title: 'Spring Boot Architecture', level: 'Beginner', minutes: 25, summary: 'Controller -> Service -> Repository -> Database layered flow.' },
      { title: 'Project Creation', level: 'Beginner', minutes: 15, summary: 'Generate a Maven Spring Boot project via Spring Initializr.' },
      { title: 'application.properties', level: 'Beginner', minutes: 15, summary: 'Configure server port, datasource, and JPA flags cleanly.' },
      { title: 'application.yml', level: 'Beginner', minutes: 15, summary: 'Hierarchical YAML config and Spring profiles (dev, prod).' },
      { title: 'Spring Boot Starters', level: 'Beginner', minutes: 15, summary: 'One dependency for Web, JPA, Security, Validation, and Test.' },
      { title: 'REST API', level: 'Beginner', minutes: 30, summary: 'HTTP methods, clean URL design, status codes, and JSON payloads.', preloaded: REST_API_LESSON },
      { title: 'REST Controllers', level: 'Beginner', minutes: 20, summary: '@Controller vs @RestController and returning ResponseEntity.' },
      { title: 'RequestMapping', level: 'Beginner', minutes: 15, summary: 'Base paths, consumes/produces headers, and routing.' },
      { title: 'GET, POST, PUT, PATCH and DELETE', level: 'Beginner', minutes: 25, summary: 'Full CRUD HTTP verbs and idempotency basics.' },
      { title: 'RequestBody', level: 'Beginner', minutes: 15, summary: 'Deserialize JSON bodies into Java DTO objects.' },
      { title: 'PathVariable', level: 'Beginner', minutes: 15, summary: 'Extract dynamic values like `/users/{id}` from URL paths.' },
      { title: 'RequestParam', level: 'Beginner', minutes: 15, summary: 'Read query string filters like `?city=Ahmedabad&page=0`.' },
      { title: 'DTO', level: 'Intermediate', minutes: 25, summary: 'Why never to expose database Entities directly in APIs.' },
      { title: 'Entity', level: 'Intermediate', minutes: 25, summary: 'Map Java classes to SQL tables with @Entity, @Id, and @GeneratedValue.' },
      { title: 'Repository', level: 'Intermediate', minutes: 25, summary: 'JpaRepository CRUD methods and derived query methods.' },
      { title: 'Service Layer', level: 'Intermediate', minutes: 20, summary: 'Keep business logic and @Transactional boundaries clean.' },
      { title: 'Spring Data JPA', level: 'Intermediate', minutes: 30, summary: 'JPQL, native queries, @Query, and auditing timestamps.' },
      { title: 'Hibernate', level: 'Intermediate', minutes: 35, summary: 'ORM mapping, relationships (@OneToMany, @ManyToOne), lazy vs eager, N+1 problem.' },
      { title: 'Database Integration', level: 'Intermediate', minutes: 25, summary: 'Connect MySQL or PostgreSQL securely using environment variables.' },
      { title: 'Validation', level: 'Intermediate', minutes: 20, summary: '@Valid, @NotBlank, @Email, @Size, and clean validation errors.' },
      { title: 'Global Exception Handling', level: 'Intermediate', minutes: 25, summary: '@RestControllerAdvice and @ExceptionHandler for consistent API error JSON.' },
      { title: 'Custom Exceptions', level: 'Intermediate', minutes: 20, summary: 'Create ResourceNotFoundException and map it cleanly to 404.' },
      { title: 'Pagination and Sorting', level: 'Intermediate', minutes: 20, summary: 'Use Pageable, Page<T>, and Sort to avoid loading huge tables.' },
      { title: 'Logging', level: 'Intermediate', minutes: 20, summary: 'SLF4J + Logback levels (INFO, DEBUG, WARN, ERROR) instead of System.out.println.' },
      { title: 'Actuator', level: 'Intermediate', minutes: 15, summary: 'Monitor /actuator/health, metrics, and production readiness.' },
      { title: 'Swagger / OpenAPI', level: 'Intermediate', minutes: 15, summary: 'Interactive API documentation using springdoc-openapi.' },
      { title: 'Spring Security', level: 'Advanced', minutes: 35, summary: 'SecurityFilterChain, authentication vs authorization, CORS, and CSRF.' },
      { title: 'JWT Authentication', level: 'Advanced', minutes: 40, summary: 'Stateless login with Header.Payload.Signature tokens and filter validation.' },
      { title: 'Role-Based Authorization', level: 'Advanced', minutes: 25, summary: 'Protect endpoints with ROLE_USER, ROLE_ADMIN, and @PreAuthorize.' },
      { title: 'BCrypt Password Encoding', level: 'Intermediate', minutes: 20, summary: 'Never store plaintext passwords; salt and hash with BCryptPasswordEncoder.' },
      { title: 'Testing with JUnit and Mockito', level: 'Advanced', minutes: 35, summary: 'Write fast unit tests for Services using @Mock, @InjectMocks, and assertions.' },
    ]),
  },
  {
    id: 'microservices',
    title: 'Microservices',
    shortTitle: 'Microservices',
    description: 'Design scalable distributed backend systems with Spring Cloud, Kafka, Docker, and resilience patterns.',
    topics: makeTopics('microservices', [
      { title: 'Monolithic vs Microservices', level: 'Beginner', minutes: 25, summary: 'Trade-offs, team scaling, and when a monolith is actually better.' },
      { title: 'Microservices Architecture', level: 'Intermediate', minutes: 30, summary: 'Independent services, API gateway, discovery, and decentralized data.' },
      { title: 'Service Discovery', level: 'Intermediate', minutes: 20, summary: 'Find dynamic service host/port addresses automatically.' },
      { title: 'Eureka Server', level: 'Intermediate', minutes: 25, summary: 'Register and discover Spring Boot services using Netflix Eureka.' },
      { title: 'API Gateway', level: 'Intermediate', minutes: 30, summary: 'Single entry point for routing, rate limiting, and JWT checks.' },
      { title: 'Inter-Service Communication', level: 'Intermediate', minutes: 20, summary: 'Sync HTTP vs Async messaging trade-offs.' },
      { title: 'OpenFeign', level: 'Intermediate', minutes: 25, summary: 'Declarative REST clients with simple Java interfaces.' },
      { title: 'RestTemplate', level: 'Beginner', minutes: 15, summary: 'Legacy synchronous HTTP client (still asked in fresher interviews).' },
      { title: 'WebClient', level: 'Intermediate', minutes: 25, summary: 'Modern non-blocking HTTP client from Spring WebFlux.' },
      { title: 'Load Balancing', level: 'Intermediate', minutes: 20, summary: 'Distribute traffic across multiple service instances safely.' },
      { title: 'Centralized Configuration', level: 'Intermediate', minutes: 20, summary: 'Manage properties for 20+ services with Spring Cloud Config.' },
      { title: 'Distributed Logging', level: 'Intermediate', minutes: 20, summary: 'Trace requests across services using correlation IDs and ELK.' },
      { title: 'Distributed Tracing', level: 'Advanced', minutes: 25, summary: 'Micrometer Tracing + Zipkin to find slow microservice hops.' },
      { title: 'Circuit Breaker', level: 'Advanced', minutes: 30, summary: 'Stop cascading failures when a downstream service goes down.' },
      { title: 'Resilience4j', level: 'Advanced', minutes: 25, summary: 'Implement CircuitBreaker, Retry, RateLimiter, and Fallback methods.' },
      { title: 'Fault Tolerance', level: 'Advanced', minutes: 20, summary: 'Timeouts, bulkheads, and graceful degradation.' },
      { title: 'Kafka', level: 'Advanced', minutes: 35, summary: 'Topics, partitions, producers, consumers, and consumer groups.' },
      { title: 'Event-Driven Architecture', level: 'Advanced', minutes: 25, summary: 'Decouple Order, Payment, and Notification services with events.' },
      { title: 'Database per Service', level: 'Intermediate', minutes: 20, summary: 'Avoid tightly coupled shared databases across microservices.' },
      { title: 'Saga Pattern', level: 'Advanced', minutes: 30, summary: 'Choreography vs Orchestration for distributed transactions.' },
      { title: 'Docker', level: 'Intermediate', minutes: 30, summary: 'Images, containers, Dockerfile for Spring Boot JARs.' },
      { title: 'Docker Compose', level: 'Intermediate', minutes: 25, summary: 'Start Spring Boot + MySQL + MongoDB + Kafka with one command.' },
      { title: 'Microservices Security', level: 'Advanced', minutes: 25, summary: 'Validate JWT at Gateway and propagate identity safely.' },
      { title: 'Deployment', level: 'Intermediate', minutes: 25, summary: 'Environment variables, health checks, and CI/CD basics.' },
    ]),
  },
  {
    id: 'mongodb',
    title: 'MongoDB',
    shortTitle: 'MongoDB',
    description: 'Learn NoSQL document modeling, CRUD queries, indexing, aggregation pipelines, and Spring Data MongoDB.',
    topics: makeTopics('mongodb', [
      { title: 'Introduction to MongoDB', level: 'Beginner', minutes: 20, summary: 'Why modern backends pair MongoDB with Java microservices.' },
      { title: 'SQL vs NoSQL', level: 'Beginner', minutes: 20, summary: 'Tables & strict schemas vs flexible JSON-like documents.' },
      { title: 'Documents and Collections', level: 'Beginner', minutes: 20, summary: 'Map SQL Database/Table/Row concepts to MongoDB equivalents.' },
      { title: 'BSON', level: 'Beginner', minutes: 15, summary: 'Binary JSON storage format supporting dates, ObjectId, and numbers.' },
      { title: 'CRUD Operations', level: 'Beginner', minutes: 25, summary: 'Complete Insert, Find, Update, and Delete overview.' },
      { title: 'Insert', level: 'Beginner', minutes: 15, summary: 'insertOne() and insertMany() syntax and ObjectId generation.' },
      { title: 'Find', level: 'Beginner', minutes: 20, summary: 'Query documents with find(), findOne(), and exact filters.' },
      { title: 'Update', level: 'Beginner', minutes: 20, summary: 'updateOne(), updateMany(), $set, $inc, and upsert.' },
      { title: 'Delete', level: 'Beginner', minutes: 15, summary: 'deleteOne() and deleteMany() safely with filters.' },
      { title: 'Query Operators', level: 'Intermediate', minutes: 20, summary: '$in, $nin, $exists, and array queries.' },
      { title: 'Comparison Operators', level: 'Intermediate', minutes: 15, summary: '$eq, $ne, $gt, $gte, $lt, $lte.' },
      { title: 'Logical Operators', level: 'Intermediate', minutes: 15, summary: 'Combine conditions using $and, $or, and $not.' },
      { title: 'Sorting', level: 'Beginner', minutes: 15, summary: 'Sort results ascending (1) or descending (-1) with limit and skip.' },
      { title: 'Projection', level: 'Beginner', minutes: 15, summary: 'Return only required fields to save network bandwidth.' },
      { title: 'Indexes', level: 'Intermediate', minutes: 25, summary: 'Speed up slow reads with single-field and compound indexes.' },
      { title: 'Aggregation Pipeline', level: 'Advanced', minutes: 35, summary: '$match, $group, $sort, $project, and $unwind stages.' },
      { title: 'Lookup', level: 'Advanced', minutes: 25, summary: 'Perform LEFT OUTER JOINs across MongoDB collections using $lookup.' },
      { title: 'Embedded Documents', level: 'Intermediate', minutes: 20, summary: 'Nest related data inside one document for fast reads.' },
      { title: 'References', level: 'Intermediate', minutes: 20, summary: 'Link separate collections when documents grow large.' },
      { title: 'MongoDB Relationships', level: 'Intermediate', minutes: 20, summary: 'One-to-One, One-to-Many, and Many-to-Many modeling patterns.' },
      { title: 'Transactions', level: 'Advanced', minutes: 20, summary: 'Multi-document ACID transactions in MongoDB replica sets.' },
      { title: 'MongoDB Atlas', level: 'Beginner', minutes: 15, summary: 'Cloud-hosted free cluster setup and connection strings.' },
      { title: 'MongoDB with Spring Boot', level: 'Intermediate', minutes: 25, summary: 'Configure spring-boot-starter-data-mongodb and @Document.' },
      { title: 'Spring Data MongoDB', level: 'Intermediate', minutes: 25, summary: 'MongoRepository, derived queries, and MongoTemplate basics.' },
    ]),
  },
  {
    id: 'additional-skills',
    title: 'Additional Backend Skills',
    shortTitle: 'SQL & Tools',
    description: 'Essential day-to-day MNC tools: SQL, Git, Maven, Postman, HTTP/HTTPS, Linux, Cloud, System Design, and Basic DSA.',
    topics: makeTopics('additional-skills', [
      { title: 'MySQL', level: 'Beginner', minutes: 25, summary: 'Relational database basics, engines, and connecting from Spring Boot.' },
      { title: 'PostgreSQL', level: 'Beginner', minutes: 25, summary: 'Industry-standard open-source SQL database used widely in startups and MNCs.' },
      { title: 'SQL Queries', level: 'Beginner', minutes: 35, summary: 'SELECT, WHERE, JOINs, GROUP BY, HAVING, subqueries, and second-highest salary.' },
      { title: 'Database Design', level: 'Intermediate', minutes: 25, summary: 'Primary keys, foreign keys, ER diagrams, and constraints.' },
      { title: 'Normalization', level: 'Intermediate', minutes: 25, summary: '1NF, 2NF, 3NF explained simply with student/order tables.' },
      { title: 'Git and GitHub', level: 'Beginner', minutes: 25, summary: 'init, add, commit, push, pull, branches, merge conflicts, and pull requests.' },
      { title: 'Maven', level: 'Beginner', minutes: 20, summary: 'pom.xml, dependencies, lifecycle (clean, compile, test, package, install).' },
      { title: 'Postman', level: 'Beginner', minutes: 20, summary: 'Test GET/POST/PUT/DELETE APIs, headers, Bearer JWT, and collections.' },
      { title: 'HTTP and HTTPS', level: 'Beginner', minutes: 20, summary: 'Request/response anatomy, headers, status codes, and TLS encryption.' },
      { title: 'REST API Best Practices', level: 'Intermediate', minutes: 20, summary: 'Versioning, pagination, idempotency, rate limits, and clean errors.' },
      { title: 'JSON', level: 'Beginner', minutes: 15, summary: 'Objects, arrays, data types, and Jackson serialization in Java.' },
      { title: 'Linux Basics', level: 'Beginner', minutes: 25, summary: 'ls, cd, grep, tail -f, ps, kill, chmod, and SSH essentials.' },
      { title: 'Docker', level: 'Intermediate', minutes: 25, summary: 'Containerize Java apps cleanly so they run identically everywhere.' },
      { title: 'Cloud Deployment', level: 'Intermediate', minutes: 25, summary: 'Overview of AWS EC2, RDS, S3, Cloud Run, and CI/CD pipelines.' },
      { title: 'System Design Basics', level: 'Advanced', minutes: 35, summary: 'Scalability, caching (Redis), load balancers, rate limiters, and queues.' },
      { title: 'Basic DSA for Interviews', level: 'Intermediate', minutes: 40, summary: 'Arrays, Strings, HashMap frequency count, two pointers, and Big-O basics.' },
    ]),
  },
];

export const ALL_TOPICS: CurriculumTopic[] = CURRICULUM.flatMap((s) => s.topics);

export function getSubjectById(id: string): CurriculumSubject | undefined {
  return CURRICULUM.find((s) => s.id === id);
}

export function getTopicById(id: string): { subject: CurriculumSubject; topic: CurriculumTopic; index: number } | undefined {
  for (const subject of CURRICULUM) {
    const index = subject.topics.findIndex((t) => t.id === id);
    if (index >= 0) return { subject, topic: subject.topics[index], index };
  }
  return undefined;
}
