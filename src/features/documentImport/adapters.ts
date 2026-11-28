import { BankQuestion, QuestionSet } from '../../types/exam';
import { QuestionDraftItem } from './types';
import {
  saveQuestionSet,
} from '../../services/storage/questionBankStore';

/**
 * Safely converts an extracted/reviewed QuestionDraftItem into MockTest's BankQuestion.
 * Nonnegotiable Security & Data Rules:
 * 1. Requires valid correctAnswer (0-3). If missing/null, throws an error rather than defaulting to 0/A!
 * 2. Never marks provenance as 'VERIFIED_PREVIOUS_YEAR' or isVerified=true from OCR/filename/AI assertion alone.
 *    Always marks sourceType as 'USER_UPLOADED' with unverified flag.
 * 3. Preserves sourcePage, sourceQuestionNumber, sourceYear, and questionSetId.
 */
export function draftItemToBankQuestion(
  draft: QuestionDraftItem,
  examSlug: string = 'rrb_ntpc'
): BankQuestion {
  if (draft.correctAnswer === null || draft.correctAnswer < 0 || draft.correctAnswer > 3) {
    throw new Error(
      `Question #${draft.sourceQuestionNumber} cannot be published: Missing verified correct answer.`
    );
  }

  if (draft.options.length < 4) {
    throw new Error(
      `Question #${draft.sourceQuestionNumber} cannot be published: Must have 4 distinct options.`
    );
  }

  // Ensure 4 distinct options array
  const formattedOptions: [string, string, string, string] = [
    draft.options[0]?.text || '',
    draft.options[1]?.text || '',
    draft.options[2]?.text || '',
    draft.options[3]?.text || '',
  ];

  return {
    id: `bq_doc_${Date.now()}_${draft.sourceQuestionNumber}_${Math.random().toString(36).substring(2, 6)}`,
    examSlug,
    subjectSlug: draft.subject.toLowerCase().replace(/\s+/g, '-'),
    topicSlug: draft.topic.toLowerCase().replace(/\s+/g, '-'),
    questionText: draft.normalizedText,
    options: formattedOptions,
    correctAnswer: draft.correctAnswer as 0 | 1 | 2 | 3,
    explanation: draft.explanation || `Extracted from page ${draft.sourcePage}${draft.sourceYear ? `, Year ${draft.sourceYear}` : ''}.`,
    difficulty: draft.difficulty.toLowerCase() as 'easy' | 'medium' | 'hard',
    sourceType: 'USER_UPLOADED',
    sourceYear: draft.sourceYear,
    sourceReference: draft.sourceExamName
      ? `${draft.sourceExamName} (Page ${draft.sourcePage})`
      : `Document Import (Page ${draft.sourcePage})`,
    isVerified: false, // Strict Rule: never auto-verify unverified user extractions
    questionSetId: draft.questionSetId,
    sourcePage: draft.sourcePage,
    sourceQuestionNumber: draft.sourceQuestionNumber,
    qualityScore: Math.round(draft.confidenceBreakdown.overallConfidence * 100),
    validationStatus: draft.status === 'HUMAN_APPROVED' ? 'APPROVED' : 'NEEDS_REVIEW',
    createdAt: new Date().toISOString(),
  };
}

/**
 * Saves an extracted document question set and its valid bank questions
 * into user-scoped local storage and triggers cloud sync.
 */
export function publishDraftSetToQuestionBank(
  setName: string,
  fileName: string,
  examSlug: string,
  drafts: QuestionDraftItem[]
): {
  questionSet: QuestionSet;
  publishedCount: number;
  skippedCount: number;
} {
  const setId = drafts[0]?.questionSetId || `set_${Date.now()}`;

  // Only publish questions that have a verified correct answer (0-3)
  const validDrafts = drafts.filter(
    (d) => d.correctAnswer !== null && d.correctAnswer >= 0 && d.correctAnswer <= 3
  );

  const bankQuestions = validDrafts.map((d) => draftItemToBankQuestion(d, examSlug));

  const questionSet: QuestionSet = {
    id: setId,
    name: setName || fileName.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '),
    fileName,
    examSlug,
    questionCount: bankQuestions.length,
    validQuestionCount: bankQuestions.length,
    status: 'READY',
    createdAt: new Date().toISOString(),
  };

  // Persist using MockTest's user-scoped store
  saveQuestionSet(questionSet, bankQuestions);

  return {
    questionSet,
    publishedCount: bankQuestions.length,
    skippedCount: drafts.length - bankQuestions.length,
  };
}
