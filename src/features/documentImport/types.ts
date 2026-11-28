/**
 * Document Import & OCR Feature Types
 * Strict typing for multi-page extraction, layout analysis, question segmentation,
 * answer key reconciliation, provenance tracking, and human review gates.
 */

export type QuestionIssueFlag =
  | 'MISSING_ANSWER'
  | 'DUPLICATE_IN_DOCUMENT'
  | 'LOW_OCR_CONFIDENCE'
  | 'ANSWER_KEY_CONFLICT'
  | 'MALFORMED_OPTIONS'
  | 'SUSPECT_MATH_NOTATION'
  | 'PROMOTIONAL_CONTENT_STRIPPED';

export type QuestionDraftStatus =
  | 'DRAFT'
  | 'NEEDS_REVIEW'
  | 'HUMAN_APPROVED'
  | 'REJECTED';

export type AnswerSourceType =
  | 'DOCUMENT_INLINE'
  | 'ANSWER_KEY_TABLE'
  | 'MANUAL_HUMAN_ENTRY'
  | 'UNRESOLVED';

export type ProvenanceVerificationStatus =
  | 'UNVERIFIED_EXTRACTED'
  | 'HUMAN_AUDITED'
  | 'OFFICIAL_EVIDENCE_CONFIRMED';

export interface RawVisualItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
}

export interface DocumentSection {
  questionNumber?: number;
  type: 'QUESTION' | 'OPTIONS' | 'ANSWER_KEY' | 'HEADER' | 'FOOTER';
  bbox: [number, number, number, number]; // [minX, minY, maxX, maxY]
  confidence: number;
}

export interface PageLayoutAnalysis {
  hasTwoColumns: boolean;
  columnDividerX?: number;
  sections: DocumentSection[];
  scannedOnly: boolean;
}

export interface DocumentPage {
  pageNumber: number;
  text: string;
  status: 'COMPLETED' | 'FAILED';
  error?: string;
  imageUrl?: string;
  width?: number;
  height?: number;
  analysis?: PageLayoutAnalysis;
  rawItems?: RawVisualItem[];
}

export interface ConfidenceBreakdown {
  layoutConfidence: number;
  questionConfidence: number;
  optionConfidence: number;
  sourceConfidence: number;
  answerConfidence: number;
  overallConfidence: number;
}

export interface QuestionDraftOption {
  key: string; // 'A' | 'B' | 'C' | 'D'
  text: string;
}

export interface QuestionDraftItem {
  id: string;
  questionSetId: string;
  sourceQuestionNumber: number;
  normalizedText: string;
  rawStem: string;
  options: QuestionDraftOption[];
  correctAnswer: number | null; // CRITICAL: 0 is Option A; null means unverified/missing!
  answerSource: AnswerSourceType;
  explanation?: string;
  topic: string;
  subject: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  status: QuestionDraftStatus;
  issueFlags: QuestionIssueFlag[];
  confidenceBreakdown: ConfidenceBreakdown;
  sourcePage: number;
  sourceYear?: number;
  sourceShift?: string;
  sourceExamName?: string;
  provenance: ProvenanceVerificationStatus;
  evidence?: {
    bbox?: [number, number, number, number];
    pageNumber?: number;
    rawSnippet?: string;
    cropImageUrl?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DocumentExtractionResult {
  fileName: string;
  totalPages: number;
  pagesProcessed: number;
  pagesFailed: number[];
  pages: DocumentPage[];
  fullText: string;
  questions: QuestionDraftItem[];
  detectedSources: Record<string, number>;
  averageConfidence: number;
  validCount: number;
  reviewCount: number;
}

export interface DocumentImportJob {
  id: string;
  userId?: string;
  fileName: string;
  fileSizeBytes: number;
  totalPages: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  errorMessage?: string;
  createdAt: string;
  completedAt?: string;
}
