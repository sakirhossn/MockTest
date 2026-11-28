import { describe, it, expect } from 'vitest';
import {
  detectTwoColumnLayout,
  sortItemsInReadingOrder,
} from '../features/documentImport/extractPdf';
import {
  normalizeMathInText,
  cleanBrandingLeaks,
  calculateConfidenceBreakdown,
  autoDetectTopic,
  extractSourceMetadata,
} from '../features/documentImport/quality';
import {
  parseAnswerKeyText,
  reconcileAnswerKeys,
} from '../features/documentImport/extractAnswerKey';
import { segmentQuestionsFromDocument } from '../features/documentImport/segmentQuestions';
import { draftItemToBankQuestion } from '../features/documentImport/adapters';
import { QuestionDraftItem, RawVisualItem } from '../features/documentImport/types';

describe('Document Import & OCR Engine Verification', () => {
  describe('Layout Detection & Reading Order Sorting', () => {
    it('detects two-column layouts when items cluster on both sides of page with central gutter', () => {
      const items: RawVisualItem[] = [
        ...Array.from({ length: 12 }, (_, i) => ({
          str: `Left text ${i}`,
          x: 100,
          y: i * 30,
          width: 200,
          height: 14,
          fontSize: 12,
        })),
        ...Array.from({ length: 12 }, (_, i) => ({
          str: `Right text ${i}`,
          x: 550,
          y: i * 30,
          width: 200,
          height: 14,
          fontSize: 12,
        })),
      ];

      const { hasTwoColumns, columnDividerX } = detectTwoColumnLayout(items, 800);
      expect(hasTwoColumns).toBe(true);
      expect(columnDividerX).toBe(400);
    });

    it('correctly orders Column 1 top-to-bottom before Column 2 in two-column documents', () => {
      const items: RawVisualItem[] = [
        { str: 'Right 1', x: 500, y: 50, width: 100, height: 12, fontSize: 12 },
        { str: 'Left 1', x: 50, y: 50, width: 100, height: 12, fontSize: 12 },
        { str: 'Right 2', x: 500, y: 150, width: 100, height: 12, fontSize: 12 },
        { str: 'Left 2', x: 50, y: 150, width: 100, height: 12, fontSize: 12 },
      ];

      const sorted = sortItemsInReadingOrder(items, true, 400);
      expect(sorted.map((it) => it.str)).toEqual([
        'Left 1',
        'Left 2',
        'Right 1',
        'Right 2',
      ]);
    });
  });

  describe('Math Formula & Text Sanitization', () => {
    it('protects exam dates from converting into mathematical fractions', () => {
      const input = 'Held on 25/05/2022 in Shift 1. Calculate the value of 3/4.';
      const output = normalizeMathInText(input);
      expect(output).toContain('25/05/2022');
      expect(output).toContain('$3/4$');
    });

    it('normalizes math symbols to LaTeX format', () => {
      const input = 'x^2 ± 4 × 5 ÷ 2 = √16';
      const output = normalizeMathInText(input);
      expect(output).toContain('x^2');
      expect(output).toContain('\\pm');
      expect(output).toContain('\\times');
      expect(output).toContain('\\div');
      expect(output).toContain('\\sqrt{16}');
    });

    it('cleans promotional branding leaks without deleting numeric option values', () => {
      const stem = 'Maths by Aditya Ranjan sir Find the value of x?';
      const option = '120';
      expect(cleanBrandingLeaks(stem)).toBe('Find the value of x?');
      expect(cleanBrandingLeaks(option)).toBe('120');
    });
  });

  describe('Question Segmentation & Invariant Gates', () => {
    it('segments question stems, separates 4 options, and preserves null answer if missing', () => {
      const docText = `
        1. If the average of five consecutive even numbers is 26, what is the largest number?
        (A) 28
        (B) 30
        (C) 32
        (D) 34

        2. Which river is known as the Sorrow of Bengal?
        (A) Damodar
        (B) Hooghly
        (C) Ganga
        (D) Teesta
        Ans: (A)
      `;

      const questions = segmentQuestionsFromDocument(docText);
      expect(questions.length).toBe(2);

      // Question 1: Missing answer must be strictly null (NEVER 0)
      expect(questions[0].sourceQuestionNumber).toBe(1);
      expect(questions[0].options.length).toBe(4);
      expect(questions[0].correctAnswer).toBeNull();
      expect(questions[0].issueFlags).toContain('MISSING_ANSWER');
      expect(questions[0].status).toBe('NEEDS_REVIEW');

      // Question 2: Inlined answer A -> 0
      expect(questions[1].sourceQuestionNumber).toBe(2);
      expect(questions[1].correctAnswer).toBe(0);
      expect(questions[1].issueFlags).not.toContain('MISSING_ANSWER');
    });

    it('detects duplicate questions within the document and flags them', () => {
      const docText = `
        1. What is the capital of France?
        (A) Paris (B) London (C) Berlin (D) Rome

        2. What is the capital of France?
        (A) Paris (B) Madrid (C) Berlin (D) Rome
      `;

      const questions = segmentQuestionsFromDocument(docText);
      expect(questions.length).toBe(2);
      expect(questions[0].issueFlags).toContain('DUPLICATE_IN_DOCUMENT');
      expect(questions[1].issueFlags).toContain('DUPLICATE_IN_DOCUMENT');
    });

    it('classifies questions into exam-specific subjects when All Subjects / Full Syllabus is selected', () => {
      const docText = `
        1. If the ratio of two numbers is 3:5 and their sum is 80, find the numbers.
        (A) 30, 50 (B) 20, 60 (C) 25, 55 (D) 35, 45

        2. Choose the correct synonym for the word 'Abundant'.
        (A) Plentiful (B) Scarce (C) Limited (D) Rare

        3. Which article of the Indian Constitution provides for the Finance Commission?
        (A) Article 280 (B) Article 324 (C) Article 356 (D) Article 370
      `;

      const wbpscClerkshipSubjects = [
        { name: 'English', slug: 'english' },
        { name: 'General Studies', slug: 'general_studies' },
        { name: 'Arithmetic', slug: 'arithmetic' },
      ];

      const questions = segmentQuestionsFromDocument(docText, [], {
        defaultSubject: 'ALL_SUBJECTS',
        examSubjects: wbpscClerkshipSubjects,
      });

      expect(questions.length).toBe(3);
      expect(questions[0].subject).toBe('Arithmetic');
      expect(questions[1].subject).toBe('English');
      expect(questions[2].subject).toBe('General Studies');
    });
  });

  describe('Answer Key Extraction & Conflict Reconciliation', () => {
    it('parses various standard answer key formats accurately', () => {
      const rawKeyText = '1-A, 2-B, 3-C, 4-D, 5:A, 6.(b)';
      const map = parseAnswerKeyText(rawKeyText);

      expect(map.get(1)).toBe(0); // A -> 0
      expect(map.get(2)).toBe(1); // B -> 1
      expect(map.get(3)).toBe(2); // C -> 2
      expect(map.get(4)).toBe(3); // D -> 3
      expect(map.get(5)).toBe(0); // A -> 0
      expect(map.get(6)).toBe(1); // b -> 1
    });

    it('flags ANSWER_KEY_CONFLICT when document answer disagrees with answer key', () => {
      const mockQuestion: QuestionDraftItem = {
        id: 'draft_1',
        questionSetId: 'set_1',
        sourceQuestionNumber: 1,
        normalizedText: 'Sample question stem?',
        rawStem: 'Sample question stem?',
        options: [
          { key: 'A', text: 'Option A' },
          { key: 'B', text: 'Option B' },
          { key: 'C', text: 'Option C' },
          { key: 'D', text: 'Option D' },
        ],
        correctAnswer: 0, // Option A from document
        answerSource: 'DOCUMENT_INLINE',
        topic: 'General',
        subject: 'Quantitative Aptitude',
        difficulty: 'MEDIUM',
        status: 'HUMAN_APPROVED',
        issueFlags: [],
        confidenceBreakdown: calculateConfidenceBreakdown({
          hasStem: true,
          stemLength: 30,
          optionsCount: 4,
          hasAnswer: true,
          answerSource: 'DOCUMENT_INLINE',
        }),
        sourcePage: 1,
        provenance: 'UNVERIFIED_EXTRACTED',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Key says Question 1 answer is Option B (index 1)
      const answerMap = new Map<number, number>([[1, 1]]);
      const { updatedQuestions, conflictCount } = reconcileAnswerKeys(
        [mockQuestion],
        answerMap
      );

      expect(conflictCount).toBe(1);
      expect(updatedQuestions[0].issueFlags).toContain('ANSWER_KEY_CONFLICT');
      expect(updatedQuestions[0].status).toBe('NEEDS_REVIEW');
    });
  });

  describe('Security & Provenance Adapters', () => {
    it('throws an error and rejects publishing if question has missing correctAnswer', () => {
      const incompleteDraft: QuestionDraftItem = {
        id: 'draft_incomplete',
        questionSetId: 'set_1',
        sourceQuestionNumber: 5,
        normalizedText: 'Question with no answer?',
        rawStem: 'Question with no answer?',
        options: [
          { key: 'A', text: 'A' },
          { key: 'B', text: 'B' },
          { key: 'C', text: 'C' },
          { key: 'D', text: 'D' },
        ],
        correctAnswer: null, // MISSING
        answerSource: 'UNRESOLVED',
        topic: 'General',
        subject: 'Quantitative Aptitude',
        difficulty: 'MEDIUM',
        status: 'NEEDS_REVIEW',
        issueFlags: ['MISSING_ANSWER'],
        confidenceBreakdown: calculateConfidenceBreakdown({
          hasStem: true,
          stemLength: 25,
          optionsCount: 4,
          hasAnswer: false,
        }),
        sourcePage: 1,
        provenance: 'UNVERIFIED_EXTRACTED',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      expect(() => draftItemToBankQuestion(incompleteDraft, 'rrb_ntpc')).toThrow(
        /Missing verified correct answer/
      );
    });

    it('enforces unverified provenance and USER_UPLOADED source type on valid draft questions', () => {
      const validDraft: QuestionDraftItem = {
        id: 'draft_valid',
        questionSetId: 'set_1',
        sourceQuestionNumber: 7,
        normalizedText: 'Valid verified question?',
        rawStem: 'Valid verified question?',
        options: [
          { key: 'A', text: 'A' },
          { key: 'B', text: 'B' },
          { key: 'C', text: 'C' },
          { key: 'D', text: 'D' },
        ],
        correctAnswer: 2, // Option C
        answerSource: 'ANSWER_KEY_TABLE',
        topic: 'General',
        subject: 'Quantitative Aptitude',
        difficulty: 'MEDIUM',
        status: 'HUMAN_APPROVED',
        issueFlags: [],
        confidenceBreakdown: calculateConfidenceBreakdown({
          hasStem: true,
          stemLength: 25,
          optionsCount: 4,
          hasAnswer: true,
          answerSource: 'ANSWER_KEY_TABLE',
        }),
        sourcePage: 2,
        sourceYear: 2022,
        provenance: 'UNVERIFIED_EXTRACTED',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const bankQ = draftItemToBankQuestion(validDraft, 'rrb_ntpc');
      expect(bankQ.correctAnswer).toBe(2);
      expect(bankQ.sourceType).toBe('USER_UPLOADED');
      expect(bankQ.isVerified).toBe(false); // Invariant: never auto-verified
      expect(bankQ.sourcePage).toBe(2);
      expect(bankQ.sourceYear).toBe(2022);
    });
  });
});
