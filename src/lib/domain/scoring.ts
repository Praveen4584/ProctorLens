export type Language =
  | "python"
  | "java"
  | "c"
  | "cpp"
  | "javascript";

export type TestCase = {
  input: string;
  expectedOutput: string;
};

export type Question = {
  id: number;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  description: string;
  examples: string;
  points: number;
  testCases: TestCase[];
};

export const LANGUAGES: {
  id: Language;
  name: string;
}[] = [
  { id: "python", name: "Python" },
  { id: "java", name: "Java" },
  { id: "c", name: "C" },
  { id: "cpp", name: "C++" },
  { id: "javascript", name: "JavaScript" },
];

export const QUESTIONS: Question[] = [
  {
    id: 1,
    title: "Sum of Array Elements",
    difficulty: "Easy",
    description:
      "Read an integer n followed by n array elements. Calculate and print the sum of all elements.",
    examples: "Input:\n3\n10 20 30\nOutput:\n60",
    points: 20,
    testCases: [
      { input: "3\n10 20 30", expectedOutput: "60" },
      { input: "4\n1 2 3 4", expectedOutput: "10" },
      { input: "2\n-5 5", expectedOutput: "0" },
      { input: "0\n", expectedOutput: "0" },
    ],
  },

  {
    id: 2,
    title: "Find Maximum Element",
    difficulty: "Easy",
    description:
      "Read an integer n followed by n array elements. Find and print the largest element.",
    examples: "Input:\n3\n5 9 2\nOutput:\n9",
    points: 20,
    testCases: [
      { input: "3\n5 9 2", expectedOutput: "9" },
      { input: "3\n-5 -2 -10", expectedOutput: "-2" },
      { input: "1\n100", expectedOutput: "100" },
    ],
  },

  {
    id: 3,
    title: "Count Even Numbers",
    difficulty: "Medium",
    description:
      "Read an integer n followed by n array elements. Count and print how many elements are even.",
    examples: "Input:\n4\n1 2 4 7\nOutput:\n2",
    points: 20,
    testCases: [
      { input: "4\n1 2 4 7", expectedOutput: "2" },
      { input: "4\n2 4 6 8", expectedOutput: "4" },
      { input: "3\n1 3 5", expectedOutput: "0" },
    ],
  },

  {
    id: 4,
    title: "Reverse an Array",
    difficulty: "Medium",
    description:
      "Read an integer n followed by n array elements. Print the elements in reverse order, separated by spaces.",
    examples: "Input:\n3\n1 2 3\nOutput:\n3 2 1",
    points: 20,
    testCases: [
      { input: "3\n1 2 3", expectedOutput: "3 2 1" },
      { input: "2\n5 10", expectedOutput: "10 5" },
      { input: "0\n", expectedOutput: "" },
    ],
  },

  {
    id: 5,
    title: "Find Second Largest",
    difficulty: "Hard",
    description:
      "Read an integer n followed by n array elements. Find and print the second-largest DISTINCT element. Print -1 if it does not exist.",
    examples: "Input:\n4\n10 5 8 20\nOutput:\n10",
    points: 20,
    testCases: [
      { input: "4\n10 5 8 20", expectedOutput: "10" },
      { input: "3\n1 2 3", expectedOutput: "2" },
      { input: "3\n5 5 4", expectedOutput: "4" },
      { input: "1\n7", expectedOutput: "-1" },
    ],
  },
];

// Normalize output so harmless whitespace differences are ignored.
export function normalizeOutput(output: string): string {
  return output.trim().replace(/\s+/g, " ");
}