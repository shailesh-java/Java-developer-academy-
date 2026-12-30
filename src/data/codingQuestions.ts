import type { CodingQuestion } from '../types';
import { BACKEND_AND_DATA_QUESTIONS } from './codingBank/backendAndData';
import { JAVA_CORE_BASIC_QUESTIONS } from './codingBank/javaCoreBasics';
import { JAVA_MODERN_CONCURRENCY_QUESTIONS } from './codingBank/javaModernConcurrency';
import { JAVA_OOP_COLLECTIONS_QUESTIONS } from './codingBank/javaOopCollections';
import { JAVA_STRINGS_ARRAYS_QUESTIONS } from './codingBank/javaStringsArrays';

const FLAGSHIP_QUESTIONS: CodingQuestion[] = [
  {
    id: 'java-reverse-string',
    title: 'Reverse a String Without Built-in reverse()',
    category: 'Java',
    subCategory: 'String Programs',
    language: 'java',
    difficulty: 'Beginner',
    problemStatement:
      'Given a string `input`, reverse all characters using a loop without calling StringBuilder.reverse(). Print the reversed string.',
    sampleInput: 'java',
    expectedOutput: 'avaj',
    starterCode: `public class Main {
    public static void main(String[] args) {
        String input = "java";
        // Write your loop here to reverse the string
        String reversed = "";
        for (int i = input.length() - 1; i >= 0; i--) {
            reversed += input.charAt(i);
        }
        System.out.println(reversed);
    }
}`,
    solutionCode: `public class Main {
    public static void main(String[] args) {
        String input = "java";
        StringBuilder reversed = new StringBuilder();
        for (int i = input.length() - 1; i >= 0; i--) {
            reversed.append(input.charAt(i));
        }
        System.out.println(reversed.toString());
    }
}`,
    explanationGu:
      'Start from the last character (length - 1) and loop backward down to index 0. At each step, append charAt(i) into a StringBuilder to keep it fast and clean.',
    explanationEn:
      'Iterate backward from the last index (`length() - 1`) to `0` and append each character into a `StringBuilder` to avoid creating extra String objects inside the loop.',
    dryRun: [
      { step: 1, action: 'Initialize', variables: 'input="java", reversed=""', explanationGu: 'Start with an empty reversed buffer.' },
      { step: 2, action: 'i = 3', variables: 'charAt(3)="a", reversed="a"', explanationGu: 'Last character "a" is appended.' },
      { step: 3, action: 'i = 2', variables: 'charAt(2)="v", reversed="av"', explanationGu: 'Next character "v" is appended.' },
      { step: 4, action: 'i = 1', variables: 'charAt(1)="a", reversed="ava"', explanationGu: 'Next character "a" is appended.' },
      { step: 5, action: 'i = 0', variables: 'charAt(0)="j", reversed="avaj"', explanationGu: 'Final character "j" completes "avaj".' },
    ],
    commonMistakes: [
      'Starting loop at `input.length()` instead of `input.length() - 1` (causes StringIndexOutOfBoundsException).',
      'Using `String +=` inside large loops instead of `StringBuilder.append()` (slower, creates garbage objects).',
    ],
    relatedInterviewQuestions: [
      'Why is String immutable in Java?',
      'Difference between String, StringBuilder, and StringBuffer?',
    ],
  },
  {
    id: 'java-palindrome-number',
    title: 'Check Palindrome Number',
    category: 'Java',
    subCategory: 'Number Programs',
    language: 'java',
    difficulty: 'Beginner',
    problemStatement:
      'Check if an integer `num` reads the same forward and backward (example: 121 -> Palindrome, 123 -> Not Palindrome).',
    sampleInput: '121',
    expectedOutput: '121 is a Palindrome',
    starterCode: `public class Main {
    public static void main(String[] args) {
        int num = 121;
        int original = num;
        int reversed = 0;
        while (num > 0) {
            int digit = num % 10;
            reversed = reversed * 10 + digit;
            num = num / 10;
        }
        if (original == reversed) {
            System.out.println(original + " is a Palindrome");
        } else {
            System.out.println(original + " is Not a Palindrome");
        }
    }
}`,
    solutionCode: `public class Main {
    public static void main(String[] args) {
        int num = 121;
        int original = num;
        int reversed = 0;
        while (num > 0) {
            int digit = num % 10;
            reversed = reversed * 10 + digit;
            num /= 10;
        }
        System.out.println(original == reversed ? original + " is a Palindrome" : original + " is Not a Palindrome");
    }
}`,
    explanationGu:
      'Save the original number first. Use `% 10` to peel off the last digit, build `reversed = reversed * 10 + digit`, then compare `original` and `reversed` at the end.',
    explanationEn:
      'Store the original value, extract digits from right to left using modulo 10, rebuild the reversed integer, and compare it with the original number.',
    dryRun: [
      { step: 1, action: 'Init', variables: 'num=121, original=121, reversed=0', explanationGu: 'Keep 121 safely in original.' },
      { step: 2, action: 'Loop 1', variables: 'digit=1, reversed=1, num=12', explanationGu: 'Extracted last digit 1.' },
      { step: 3, action: 'Loop 2', variables: 'digit=2, reversed=12, num=1', explanationGu: 'Appended digit 2.' },
      { step: 4, action: 'Loop 3', variables: 'digit=1, reversed=121, num=0', explanationGu: 'Built 121, loop finishes and matches original.' },
    ],
    commonMistakes: [
      'Forgetting to save `original = num` before the loop modifies `num` to 0.',
      'Not handling negative numbers (negative numbers are typically not palindromes).',
    ],
    relatedInterviewQuestions: [
      'Explain % (modulo) vs / (division) operator in Java.',
      'How would you check palindrome for a String?',
    ],
  },
  {
    id: 'java-frequency-hashmap',
    title: 'Count Character Frequency Using HashMap',
    category: 'Java',
    subCategory: 'Collections & Generics',
    language: 'java',
    difficulty: 'Intermediate',
    problemStatement:
      'Given a string `"programming"`, count how many times each character appears using a `LinkedHashMap<Character, Integer>`.',
    sampleInput: 'programming',
    expectedOutput: '{p=1, r=2, o=1, g=2, a=1, m=2, i=1, n=1}',
    starterCode: `import java.util.LinkedHashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        String word = "programming";
        Map<Character, Integer> freq = new LinkedHashMap<>();
        for (char ch : word.toCharArray()) {
            freq.put(ch, freq.getOrDefault(ch, 0) + 1);
        }
        System.out.println(freq);
    }
}`,
    solutionCode: `import java.util.LinkedHashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        String word = "programming";
        Map<Character, Integer> freq = new LinkedHashMap<>();
        for (char ch : word.toCharArray()) {
            freq.put(ch, freq.getOrDefault(ch, 0) + 1);
        }
        System.out.println(freq);
    }
}`,
    explanationGu:
      'Each character is stored as a map key and its occurrence count as the value. `getOrDefault(ch, 0) + 1` means: if this is the first time we see the character, start from 0 and add 1.',
    explanationEn:
      'Iterate over each character and increment its count using `getOrDefault(ch, 0) + 1`. `LinkedHashMap` preserves insertion order.',
    dryRun: [
      { step: 1, action: 'ch = p', variables: 'freq={p=1}', explanationGu: 'First time seeing p: 0 + 1 = 1.' },
      { step: 2, action: 'ch = r', variables: 'freq={p=1, r=1}', explanationGu: 'First time seeing r: 0 + 1 = 1.' },
      { step: 3, action: 'ch = r (again)', variables: 'r already 1 -> 2', explanationGu: 'Saw r again, so count becomes 2.' },
    ],
    commonMistakes: [
      'Calling `freq.get(ch) + 1` without null check (throws NullPointerException).',
      'Forgetting difference between HashMap (unordered) and LinkedHashMap (insertion order).',
    ],
    relatedInterviewQuestions: [
      'How does HashMap work internally in Java?',
      'Difference between HashMap and ConcurrentHashMap?',
    ],
  },
  {
    id: 'java-stream-filter',
    title: 'Java 8 Stream: Filter High-Salary Employees',
    category: 'Java',
    subCategory: 'Java 8 Streams & Lambda',
    language: 'java',
    difficulty: 'Intermediate',
    problemStatement:
      'Given a list of employee salaries `[30000, 55000, 80000, 42000, 95000]`, use Java 8 Stream API to keep salaries >= 50000, sort them ascending, and collect into a List.',
    sampleInput: '[30000, 55000, 80000, 42000, 95000]',
    expectedOutput: '[55000, 80000, 95000]',
    starterCode: `import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> salaries = Arrays.asList(30000, 55000, 80000, 42000, 95000);
        List<Integer> high = salaries.stream()
            .filter(s -> s >= 50000)
            .sorted()
            .collect(Collectors.toList());
        System.out.println(high);
    }
}`,
    solutionCode: `import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> salaries = Arrays.asList(30000, 55000, 80000, 42000, 95000);
        List<Integer> high = salaries.stream()
            .filter(s -> s >= 50000)
            .sorted()
            .toList();
        System.out.println(high);
    }
}`,
    explanationGu:
      'Think of a Stream like a factory conveyor belt: `filter()` removes salaries under 50000, `sorted()` puts them in ascending order, and `toList()` collects the final result.',
    explanationEn:
      'Convert the list to a stream, keep matching elements via `filter`, sort with `sorted()`, and materialize the output with a terminal collector.',
    dryRun: [
      { step: 1, action: 'stream()', variables: '[30000, 55000, 80000, 42000, 95000]', explanationGu: 'Stream pipeline begins.' },
      { step: 2, action: 'filter(s >= 50000)', variables: '[55000, 80000, 95000]', explanationGu: '30000 and 42000 are filtered out.' },
      { step: 3, action: 'sorted().toList()', variables: '[55000, 80000, 95000]', explanationGu: 'Final sorted list is returned.' },
    ],
    commonMistakes: [
      'Forgetting a terminal operation (`collect` / `toList` / `forEach`) — streams are lazy and do nothing without one!',
      'Using the same Stream object twice (throws IllegalStateException).',
    ],
    relatedInterviewQuestions: [
      'Difference between intermediate and terminal operations in Stream API?',
      'map() vs flatMap()?',
    ],
  },
  {
    id: 'sb-rest-crud',
    title: 'Spring Boot REST CRUD Controller with DTO & Validation',
    category: 'Spring Boot',
    subCategory: 'Spring Boot & Security',
    language: 'java',
    difficulty: 'Intermediate',
    problemStatement:
      'Write a Spring Boot REST controller `/api/users` supporting GET by id, POST create with `@Valid`, and DELETE returning proper HTTP status codes.',
    sampleInput: 'POST /api/users { "name": "Priya", "email": "priya@example.com" }',
    expectedOutput: 'HTTP 201 Created with saved UserDto JSON',
    starterCode: `@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserDto> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(userService.findById(id));
    }

    @PostMapping
    public ResponseEntity<UserDto> createUser(@Valid @RequestBody UserDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.save(dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.delete(id);
        return ResponseEntity.noContent().build();
    }
}`,
    solutionCode: `@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserDto> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(userService.findById(id));
    }

    @PostMapping
    public ResponseEntity<UserDto> createUser(@Valid @RequestBody UserDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.save(dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.delete(id);
        return ResponseEntity.noContent().build();
    }
}`,
    explanationGu:
      'Constructor injection supplies `UserService`. `@Valid` blocks invalid JSON inputs before business logic runs. GET returns 200 OK, POST returns 201 Created, and DELETE returns 204 No Content.',
    explanationEn:
      'Uses constructor injection, DTO validation with `@Valid`, and clean REST status codes (200 OK, 201 Created, 204 No Content).',
    dryRun: [
      { step: 1, action: 'HTTP POST arrives', variables: 'dto={name:"Priya", email:"priya@example.com"}', explanationGu: 'Jackson parses incoming JSON into UserDto.' },
      { step: 2, action: '@Valid runs', variables: 'name non-blank, email valid', explanationGu: 'Request proceeds only when validation passes.' },
      { step: 3, action: 'userService.save(dto)', variables: 'saved={id:1, ...}', explanationGu: 'Service layer persists the record.' },
      { step: 4, action: 'ResponseEntity 201', variables: 'HTTP 201 Created', explanationGu: 'Client receives saved JSON response.' },
    ],
    commonMistakes: [
      'Returning Entity instead of DTO.',
      'Using field `@Autowired` instead of constructor injection.',
    ],
    relatedInterviewQuestions: [
      'Why is constructor injection preferred over field injection?',
      'How does @RestControllerAdvice handle errors?',
    ],
  },
  {
    id: 'ms-openfeign-circuit',
    title: 'Microservice Inter-Service Call with OpenFeign & Circuit Breaker',
    category: 'Microservices',
    subCategory: 'Microservices & Cloud',
    language: 'java',
    difficulty: 'Advanced',
    problemStatement:
      'Create a FeignClient calling `PAYMENT-SERVICE` and wrap the call with a Resilience4j `@CircuitBreaker` fallback method.',
    sampleInput: 'orderService.getPaymentStatus(101L)',
    expectedOutput: 'Returns payment response or fallback "PENDING_RETRY" if payment service is down',
    starterCode: `@FeignClient(name = "PAYMENT-SERVICE")
public interface PaymentClient {
    @GetMapping("/api/payments/order/{orderId}")
    PaymentDto getByOrderId(@PathVariable("orderId") Long orderId);
}

@Service
public class OrderService {
    private final PaymentClient paymentClient;

    public OrderService(PaymentClient paymentClient) {
        this.paymentClient = paymentClient;
    }

    @CircuitBreaker(name = "paymentCB", fallbackMethod = "paymentFallback")
    public PaymentDto fetchPayment(Long orderId) {
        return paymentClient.getByOrderId(orderId);
    }

    public PaymentDto paymentFallback(Long orderId, Throwable ex) {
        return new PaymentDto(orderId, "PENDING_RETRY");
    }
}`,
    solutionCode: `@FeignClient(name = "PAYMENT-SERVICE")
public interface PaymentClient {
    @GetMapping("/api/payments/order/{orderId}")
    PaymentDto getByOrderId(@PathVariable("orderId") Long orderId);
}

@Service
public class OrderService {
    private final PaymentClient paymentClient;

    public OrderService(PaymentClient paymentClient) {
        this.paymentClient = paymentClient;
    }

    @CircuitBreaker(name = "paymentCB", fallbackMethod = "paymentFallback")
    public PaymentDto fetchPayment(Long orderId) {
        return paymentClient.getByOrderId(orderId);
    }

    public PaymentDto paymentFallback(Long orderId, Throwable ex) {
        return new PaymentDto(orderId, "PENDING_RETRY");
    }
}`,
    explanationGu:
      'OpenFeign removes boilerplate HTTP client code when calling another microservice. If PAYMENT-SERVICE goes down, the Circuit Breaker returns a safe fallback response instead of crashing the whole app.',
    explanationEn:
      'OpenFeign removes boilerplate HTTP code, while Resilience4j opens the circuit during failures and serves a safe fallback response.',
    dryRun: [
      { step: 1, action: 'Call fetchPayment(101)', variables: 'circuit=CLOSED', explanationGu: 'Normal case: request goes to PAYMENT-SERVICE.' },
      { step: 2, action: 'Downstream fails repeatedly', variables: 'failureRate > threshold', explanationGu: 'Circuit transitions to OPEN.' },
      { step: 3, action: 'Fallback triggered', variables: 'status="PENDING_RETRY"', explanationGu: 'User gets a graceful fallback instead of an error.' },
    ],
    commonMistakes: [
      'Fallback method parameters must match the original method PLUS a `Throwable` parameter at the end.',
    ],
    relatedInterviewQuestions: [
      'Explain CLOSED, OPEN, and HALF_OPEN states of a Circuit Breaker.',
      'Difference between RestTemplate, WebClient, and OpenFeign?',
    ],
  },
  {
    id: 'sql-second-highest-salary',
    title: 'Find Second Highest Salary (Real SQLite)',
    category: 'SQL',
    subCategory: 'SQL Queries (Live SQLite)',
    language: 'sql',
    difficulty: 'Beginner',
    problemStatement:
      'Run a real SQL query on the preloaded `employees` table to find the second highest distinct salary.',
    sampleInput: 'Preloaded employees table (8 rows)',
    expectedOutput: '82000',
    starterCode: `SELECT MAX(salary) AS second_highest_salary
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);`,
    solutionCode: `SELECT MAX(salary) AS second_highest_salary
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);`,
    explanationGu:
      'The inner query finds the highest salary (120000). The outer query picks the maximum salary strictly smaller than 120000, giving the exact second highest salary.',
    explanationEn:
      'The subquery gets the highest salary (`120000`), and the outer query picks the maximum salary strictly less than that.',
    dryRun: [
      { step: 1, action: 'Inner subquery', variables: 'MAX(salary) = 120000', explanationGu: 'Found top salary.' },
      { step: 2, action: 'Filter WHERE', variables: 'salaries < 120000', explanationGu: 'Excluded top salary row(s).' },
      { step: 3, action: 'Outer MAX()', variables: '82000', explanationGu: 'Second highest salary returned.' },
    ],
    commonMistakes: [
      'Using `ORDER BY salary DESC LIMIT 1 OFFSET 1` without `DISTINCT` (fails if two people share the top salary).',
    ],
    relatedInterviewQuestions: [
      'Difference between WHERE and HAVING?',
      'Explain INNER JOIN vs LEFT JOIN.',
    ],
  },
  {
    id: 'sql-dept-avg-salary',
    title: 'Average Salary by Department with JOIN (Real SQLite)',
    category: 'SQL',
    subCategory: 'SQL Queries (Live SQLite)',
    language: 'sql',
    difficulty: 'Intermediate',
    problemStatement:
      'Join `employees` and `departments` and display each department name, headcount, and average salary sorted highest first.',
    sampleInput: 'employees + departments tables',
    expectedOutput: 'Department rows with employee_count and avg_salary',
    starterCode: `SELECT d.name AS department,
       COUNT(e.id) AS employee_count,
       ROUND(AVG(e.salary), 0) AS avg_salary
FROM departments d
LEFT JOIN employees e ON e.department_id = d.id
GROUP BY d.id, d.name
ORDER BY avg_salary DESC;`,
    solutionCode: `SELECT d.name AS department,
       COUNT(e.id) AS employee_count,
       ROUND(AVG(e.salary), 0) AS avg_salary
FROM departments d
LEFT JOIN employees e ON e.department_id = d.id
GROUP BY d.id, d.name
ORDER BY avg_salary DESC;`,
    explanationGu:
      'LEFT JOIN keeps every department (even empty ones), GROUP BY combines employees per department, and COUNT/AVG summarize headcount and pay.',
    explanationEn:
      'Groups joined employee rows by department and aggregates count and rounded average salary.',
    dryRun: [
      { step: 1, action: 'LEFT JOIN', variables: 'Combine departments + employees', explanationGu: 'Joined both tables on department_id.' },
      { step: 2, action: 'GROUP BY', variables: '4 department buckets', explanationGu: 'Created one bucket per department.' },
      { step: 3, action: 'ORDER BY DESC', variables: 'Sorted highest avg first', explanationGu: 'Ranked departments highest average first.' },
    ],
    commonMistakes: [
      'Putting non-aggregated columns in SELECT without listing them in GROUP BY.',
    ],
    relatedInterviewQuestions: [
      'What is database normalization (1NF, 2NF, 3NF)?',
      'When do you use LEFT JOIN over INNER JOIN?',
    ],
  },
  {
    id: 'mongo-agg-orders',
    title: 'MongoDB Aggregation: Revenue by City',
    category: 'MongoDB',
    subCategory: 'MongoDB Queries',
    language: 'mongodb',
    difficulty: 'Intermediate',
    problemStatement:
      'Using the in-memory MongoDB sandbox (`orders` collection), filter DELIVERED orders, group by `city`, calculate total revenue, and sort descending.',
    sampleInput: 'Sample orders collection',
    expectedOutput: 'Grouped city totals sorted descending',
    starterCode: `db.orders.aggregate([
  { $match: { status: "DELIVERED" } },
  { $group: { _id: "$city", totalRevenue: { $sum: "$amount" }, orderCount: { $sum: 1 } } },
  { $sort: { totalRevenue: -1 } }
])`,
    solutionCode: `db.orders.aggregate([
  { $match: { status: "DELIVERED" } },
  { $group: { _id: "$city", totalRevenue: { $sum: "$amount" }, orderCount: { $sum: 1 } } },
  { $sort: { totalRevenue: -1 } }
])`,
    explanationGu:
      'An aggregation pipeline runs step by step: `$match` keeps only DELIVERED orders, `$group` sums revenue per city, and `$sort` puts the highest-revenue city first.',
    explanationEn:
      'Processes documents through stages: `$match` filters delivered orders, `$group` sums amount per city, and `$sort` ranks highest first.',
    dryRun: [
      { step: 1, action: '$match', variables: '2 delivered orders left', explanationGu: 'Excluded PENDING/SHIPPED orders.' },
      { step: 2, action: '$group', variables: 'Pune: 6200, Ahmedabad: 3500', explanationGu: 'Summed order amounts per city.' },
      { step: 3, action: '$sort', variables: 'Pune first, Ahmedabad second', explanationGu: 'Sorted cities by revenue descending.' },
    ],
    commonMistakes: [
      'Putting `$group` before `$match` (processes unnecessary documents and hurts performance).',
    ],
    relatedInterviewQuestions: [
      'SQL vs NoSQL — when would you pick MongoDB?',
      'How do indexes speed up MongoDB queries?',
    ],
  },
  {
    id: 'js-two-sum',
    title: 'Two Sum Problem (Runs Live in JS Sandbox)',
    category: 'JavaScript',
    subCategory: 'JavaScript & Python Warmups',
    language: 'javascript',
    difficulty: 'Beginner',
    problemStatement:
      'Given an array `[2, 7, 11, 15]` and target `9`, find the two indices whose numbers add up to target.',
    sampleInput: '[2, 7, 11, 15], target = 9',
    expectedOutput: '[0,1]',
    starterCode: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) {
      return [seen.get(need), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}

console.log(twoSum([2, 7, 11, 15], 9));`,
    solutionCode: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}
console.log(twoSum([2, 7, 11, 15], 9));`,
    explanationGu:
      'Save every visited number and its index inside a Map. On each step check if `target - current` is already in the Map. That solves Two Sum in fast O(n) time.',
    explanationEn:
      'Use a hash map to store visited numbers and their indices for O(n) lookup instead of nested O(n^2) loops.',
    dryRun: [
      { step: 1, action: 'i=0, num=2', variables: 'need=7, seen={2:0}', explanationGu: '7 is not seen yet, store 2 -> 0.' },
      { step: 2, action: 'i=1, num=7', variables: 'need=2, FOUND at 0!', explanationGu: 'Found 2 in map! Answer is [0, 1].' },
    ],
    commonMistakes: ['Using nested loops (O(n^2)) when HashMap solves it in O(n).'],
    relatedInterviewQuestions: [
      'Explain time complexity of HashMap lookup.',
      'What if no pair exists?',
    ],
  },
  {
    id: 'py-fizzbuzz',
    title: 'FizzBuzz Logic (Runs Live in Python 3 Sandbox)',
    category: 'Python',
    subCategory: 'JavaScript & Python Warmups',
    language: 'python',
    difficulty: 'Beginner',
    problemStatement:
      'Print numbers from 1 to 15. Print "Fizz" for multiples of 3, "Buzz" for multiples of 5, and "FizzBuzz" for multiples of both.',
    sampleInput: '1..15',
    expectedOutput: '1 2 Fizz 4 Buzz ... FizzBuzz',
    starterCode: `for i in range(1, 16):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`,
    solutionCode: `for i in range(1, 16):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`,
    explanationGu:
      'Always check `i % 15 == 0` first (divisible by both 3 and 5). If you check `% 3` first, 15 would mistakenly print only "Fizz".',
    explanationEn:
      'Always check divisibility by both 3 and 5 (`% 15 == 0`) first before individual checks.',
    dryRun: [
      { step: 1, action: 'i=3', variables: '3%3==0 -> Fizz', explanationGu: 'Divisible by 3.' },
      { step: 2, action: 'i=5', variables: '5%5==0 -> Buzz', explanationGu: 'Divisible by 5.' },
      { step: 3, action: 'i=15', variables: '15%15==0 -> FizzBuzz', explanationGu: 'Divisible by both 3 and 5!' },
    ],
    commonMistakes: ['Checking `% 3` before `% 15`, which hides the FizzBuzz case.'],
    relatedInterviewQuestions: ['Why does condition order matter in if-else chains?'],
  },
];

export const CODING_QUESTIONS: CodingQuestion[] = [
  ...FLAGSHIP_QUESTIONS,
  ...JAVA_CORE_BASIC_QUESTIONS,
  ...JAVA_STRINGS_ARRAYS_QUESTIONS,
  ...JAVA_OOP_COLLECTIONS_QUESTIONS,
  ...JAVA_MODERN_CONCURRENCY_QUESTIONS,
  ...BACKEND_AND_DATA_QUESTIONS,
];
