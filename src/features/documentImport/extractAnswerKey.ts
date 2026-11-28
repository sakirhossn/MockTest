import { QuestionDraftItem, DocumentPage } from './types';

/**
 * Parses raw answer key text into a Map of questionNumber -> zero-based option index (0, 1, 2, 3).
 * Supports standard Indian competitive exam answer sheet formats:
 * - "1-A, 2-B, 3-C, 4-D"
 * - "1. (b) 2. (c) 3. (a)"
 * - "Q1: A\nQ2: C\nQ3: D"
 * - Tabular numbered grids
 */
export function parseAnswerKeyText(rawText: string): Map<number, number> {
  const result = new Map<number, number>();
  if (!rawText) return result;

  // Pattern 1: "1-A", "1:B", "1. (c)", "1.(d)", "1. A", "Q.1-B"
  const pattern1 = /(?:Q\.?\s*)?(\d{1,3})\s*[:\-\.=\)]\s*\(?([a-dA-D1-4])\)?/g;
  let match: RegExpExecArray | null;

  while ((match = pattern1.exec(rawText)) !== null) {
    const qNum = parseInt(match[1], 10);
    const ansChar = match[2].toUpperCase();
    let ansIdx = -1;

    if (ansChar >= 'A' && ansChar <= 'D') {
      ansIdx = ansChar.charCodeAt(0) - 65; // 'A'->0, 'B'->1, 'C'->2, 'D'->3
    } else if (ansChar >= '1' && ansChar <= '4') {
      ansIdx = parseInt(ansChar, 10) - 1; // '1'->0, '2'->1, '3'->2, '4'->3
    }

    if (ansIdx >= 0 && ansIdx <= 3) {
      result.set(qNum, ansIdx);
    }
  }

  // Pattern 2: Tabular whitespace pairs e.g. "1 A  2 B  3 C"
  if (result.size === 0) {
    const pattern2 = /\b(\d{1,3})\s+([a-dA-D])\b/g;
    while ((match = pattern2.exec(rawText)) !== null) {
      const qNum = parseInt(match[1], 10);
      const ansChar = match[2].toUpperCase();
      const ansIdx = ansChar.charCodeAt(0) - 65;
      if (ansIdx >= 0 && ansIdx <= 3) {
        result.set(qNum, ansIdx);
      }
    }
  }

  return result;
}

/**
 * Searches the end of the document for an "Answer Key" / "Answers" section.
 */
export function extractAnswerKeyFromDocument(
  fullText: string,
  pages: DocumentPage[]
): Map<number, number> {
  const answerKeyHeadingRegex = /(?:ANSWER\s*KEY|ANSWERS|उत्तर\s*कुंजी|SOLUTIONS?)\b/i;

  // Search last 3 pages first
  const searchPages = pages.slice(-3);
  for (const page of searchPages) {
    if (answerKeyHeadingRegex.test(page.text)) {
      const parsed = parseAnswerKeyText(page.text);
      if (parsed.size > 0) {
        return parsed;
      }
    }
  }

  // Fallback: search full text for heading
  const headingMatch = fullText.search(answerKeyHeadingRegex);
  if (headingMatch !== -1) {
    const trailingText = fullText.slice(headingMatch);
    const parsed = parseAnswerKeyText(trailingText);
    if (parsed.size > 0) {
      return parsed;
    }
  }

  return new Map<number, number>();
}

/**
 * Reconciles parsed answer keys against extracted question drafts.
 * Protects against silent overwrites: if a question already had an inline answer
 * that contradicts the key, flags ANSWER_KEY_CONFLICT for human review!
 */
export function reconcileAnswerKeys(
  questions: QuestionDraftItem[],
  answerMap: Map<number, number>
): {
  updatedQuestions: QuestionDraftItem[];
  matchedCount: number;
  conflictCount: number;
} {
  let matchedCount = 0;
  let conflictCount = 0;

  const updatedQuestions = questions.map((q) => {
    const keyAnswer = answerMap.get(q.sourceQuestionNumber);
    if (keyAnswer === undefined) {
      return q;
    }

    matchedCount++;

    // Check for conflict
    if (q.correctAnswer !== null && q.correctAnswer !== keyAnswer) {
      conflictCount++;
      const flags = new Set(q.issueFlags);
      flags.add('ANSWER_KEY_CONFLICT');

      return {
        ...q,
        status: 'NEEDS_REVIEW' as const,
        issueFlags: Array.from(flags),
        explanation: (q.explanation || '') +
          ` [Conflict: Document inferred Option ${String.fromCharCode(65 + q.correctAnswer)}, Answer Key specified Option ${String.fromCharCode(65 + keyAnswer)}]`,
        updatedAt: new Date().toISOString(),
      };
    }

    // Apply answer key where missing or confirming
    const nextFlags = q.issueFlags.filter(
      (f) => f !== 'MISSING_ANSWER' && f !== 'ANSWER_KEY_CONFLICT'
    );
    const isNowValid = q.rawStem.length > 10 && q.options.length === 4;

    return {
      ...q,
      correctAnswer: keyAnswer,
      answerSource: 'ANSWER_KEY_TABLE' as const,
      issueFlags: nextFlags,
      status: (isNowValid ? 'HUMAN_APPROVED' : 'NEEDS_REVIEW') as any,
      confidenceBreakdown: {
        ...q.confidenceBreakdown,
        answerConfidence: 0.98,
        overallConfidence: Math.min(
          1,
          q.confidenceBreakdown.overallConfidence + 0.2
        ),
      },
      updatedAt: new Date().toISOString(),
    };
  });

  return {
    updatedQuestions,
    matchedCount,
    conflictCount,
  };
}
