// Define the structure of a question's option
interface QuestionOption {
  key: string;
  text: string;
}

// Define the structure of the result our matcher will return
export interface MatchResult {
  matchedKeys: string[]; // Array of keys for the options that were matched
  command: "next" | null; // A special command, e.g., if the user says "next"
}

// A list of common words to ignore when creating keywords
const stopWords = [
  "a",
  "an",
  "the",
  "in",
  "on",
  "of",
  "is",
  "at",
  "or",
  "to",
  "my",
  "is",
  "it",
  "hurts",
  "pain",
];

/**
 * Cleans and normalizes a string for matching.
 * - Converts to lowercase
 * - Removes punctuation
 * @param text The input string
 * @returns The cleaned string
 */
function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, ""); // Remove common punctuation
}

/**
 * Extracts meaningful keywords from an option's text.
 * e.g., "Top or outside" -> ["top", "outside"]
 * @param optionText The text of the option
 * @returns An array of keywords
 */
function getKeywordsFromOption(optionText: string): string[] {
  const normalized = normalizeText(optionText);
  return normalized
    .split(" ")
    .filter((word) => word.length > 1 && !stopWords.includes(word));
}

/**
 * The main function to match a user's transcript against a set of options.
 * @param transcript The raw speech-to-text transcript from the user.
 * @param options The array of possible options for the current question.
 * @param allowMultipleSelection A boolean to determine if we should listen for a "next" command.
 * @returns A MatchResult object containing matched keys and any command detected.
 */
export function matchAnswer(
  transcript: string,
  options: QuestionOption[],
  allowMultipleSelection: boolean
): MatchResult {
  const normalizedTranscript = normalizeText(transcript);
  const matchedKeys: string[] = [];

  if (!normalizedTranscript) {
    return { matchedKeys: [], command: null };
  }

  // Iterate over each possible option to check for a match
  for (const option of options) {
    const keywords = getKeywordsFromOption(option.text);

    // If any of the option's keywords are found in the user's transcript, we have a match.
    if (keywords.some((keyword) => normalizedTranscript.includes(keyword))) {
      matchedKeys.push(option.key);
    }
  }

  // For multi-select questions, check if the user said "next" to finish their selection.
  let command: "next" | null = null;
  if (allowMultipleSelection && normalizedTranscript.includes("next")) {
    command = "next";
  }

  return { matchedKeys, command };
}
