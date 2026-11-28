import {
  QuestionDraftItem,
  QuestionDraftOption,
  QuestionIssueFlag,
  DocumentPage,
} from './types';
import {
  normalizeMathInText,
  cleanBrandingLeaks,
  calculateConfidenceBreakdown,
  computeQuestionBoundingBox,
  extractSourceMetadata,
  autoDetectTopic,
  inferSubjectFromText,
} from './quality';

export interface ExamSubjectInfo {
  name: string;
  slug: string;
}

export interface SegmentationOptions {
  defaultTopic?: string;
  defaultSubject?: string;
  setId?: string;
  examSubjects?: ExamSubjectInfo[];
}

/**
 * Calculates string similarity between two question stems to flag duplicates.
 */
function isSimilarQuestion(stemA: string, stemB: string): boolean {
  const cleanA = stemA.toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanB = stemB.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (cleanA.length < 15 || cleanB.length < 15) return false;
  if (cleanA === cleanB) return true;
  if (cleanA.includes(cleanB) || cleanB.includes(cleanA)) return true;
  return false;
}

/**
 * Deterministically segments questions, options, and inline answers from document text and pages.
 */
export function segmentQuestionsFromDocument(
  fullText: string,
  pages: DocumentPage[] = [],
  options: SegmentationOptions = {}
): QuestionDraftItem[] {
  const {
    defaultTopic = 'General',
    defaultSubject = 'Quantitative Aptitude',
    setId = `set_${Date.now()}`,
    examSubjects = [],
  } = options;

  const isAllSubjectsScope =
    !defaultSubject ||
    defaultSubject === 'ALL_SUBJECTS' ||
    defaultSubject === 'FULL_SYLLABUS' ||
    defaultSubject.toLowerCase().includes('all subject') ||
    defaultSubject.toLowerCase().includes('full syllabus');

  let currentSectionSubject: string | null = null;

  const questions: QuestionDraftItem[] = [];
  if (!fullText) return questions;

  // Split text by question markers:
  // Examples: "Q.1", "Q1.", "1.", "1)", "(1)", "Question 1:", "प्रश्न 1."
  const qMarkerPattern = /(?:^|\n)\s*(?:Q\.?\s*(\d{1,3})|(\d{1,3})[\.\)]|\((\d{1,3})\)|(?:Question|प्रश्न)\s*(\d{1,3})\.?)\s*[:\-\.]?\s*/gi;

  const matches: { index: number; qNum: number; markerLength: number }[] = [];
  let m: RegExpExecArray | null;

  while ((m = qMarkerPattern.exec(fullText)) !== null) {
    const qNumStr = m[1] || m[2] || m[3] || m[4];
    const qNum = parseInt(qNumStr, 10);
    matches.push({
      index: m.index,
      qNum,
      markerLength: m[0].length,
    });
  }

  // If no numbered markers found, fallback to block splitting by double newline
  if (matches.length === 0) {
    const rawBlocks = fullText.split(/\n{2,}/).filter((b) => b.trim().length > 30);
    rawBlocks.forEach((block, idx) => {
      matches.push({
        index: fullText.indexOf(block),
        qNum: idx + 1,
        markerLength: 0,
      });
    });
  }

  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    const startIndex = current.index + current.markerLength;
    const endIndex = i < matches.length - 1 ? matches[i + 1].index : fullText.length;
    const rawBlock = fullText.substring(startIndex, endIndex).trim();

    if (rawBlock.length < 15) continue;

    // Detect if an intervening section header appeared before this question
    const preText = i === 0
      ? fullText.substring(0, current.index)
      : fullText.substring(matches[i - 1].index + matches[i - 1].markerLength, current.index);

    const sectionMatch = preText.match(/(?:(?:SECTION|PART|বিভাগ|খণ্ড)\s*[-:–]?[A-Za-z0-9IVX]*\s*[:\-\.]?\s*([^\n\r]+)|(?:^|\n)\s*(ARITHMETIC|MATHEMATICS|GENERAL STUDIES|GENERAL AWARENESS|ENGLISH|REASONING|পাটিগণিত|সাধারণ জ্ঞান|ইংরেজি)\b)/i);
    if (sectionMatch) {
      const candidateHeader = (sectionMatch[1] || sectionMatch[2] || '').trim();
      const detected = inferSubjectFromText(candidateHeader, examSubjects);
      if (detected) {
        currentSectionSubject = detected;
      }
    }

    // Detect which page this question originates from
    let sourcePageNum = 1;
    let charOffsetAccumulator = 0;
    for (const p of pages) {
      charOffsetAccumulator += (p.text.length + 20);
      if (current.index <= charOffsetAccumulator) {
        sourcePageNum = p.pageNumber;
        break;
      }
    }

    const pageObj = pages.find((p) => p.pageNumber === sourcePageNum) || pages[0];

    // Extract Options: (a), (b), (c), (d) or (A), (B), (C), (D) or (1), (2), (3), (4)
    // Matches option keys prefixed by newline, multiple spaces, or single space when parenthesized: "(A) ..."
    const optionSplitPattern = /(?:\n|\s{2,}|\s+(?=\([a-dA-D1-4]\)))(?:\(?([a-dA-D1-4])\)|\b([a-dA-D1-4])[\.\)])\s+/g;
    const optMatches: { index: number; key: string }[] = [];
    let optM: RegExpExecArray | null;

    while ((optM = optionSplitPattern.exec(rawBlock)) !== null) {
      const keyStr = (optM[1] || optM[2]).toUpperCase();
      let normKey = keyStr;
      if (keyStr >= '1' && keyStr <= '4') {
        normKey = String.fromCharCode(65 + parseInt(keyStr, 10) - 1);
      }
      optMatches.push({ index: optM.index, key: normKey });
    }

    let stemText = rawBlock;
    const optionsList: QuestionDraftOption[] = [];

    if (optMatches.length >= 2) {
      stemText = rawBlock.substring(0, optMatches[0].index).trim();

      for (let oIdx = 0; oIdx < optMatches.length; oIdx++) {
        const oCurr = optMatches[oIdx];
        const oStart = oCurr.index;
        const oEnd = oIdx < optMatches.length - 1 ? optMatches[oIdx + 1].index : rawBlock.length;
        const rawOptText = rawBlock.substring(oStart, oEnd);

        // Strip the option prefix marker e.g. "(a) " or "A. "
        const cleanedOptText = rawOptText
          .replace(/^\s*(?:\(?[a-dA-D1-4]\)?|[a-dA-D1-4][\.\)])\s*/i, '')
          .trim();

        optionsList.push({
          key: oCurr.key,
          text: normalizeMathInText(cleanBrandingLeaks(cleanedOptText)),
        });
      }
    }

    // Inline Answer Key Detection: e.g. "Ans: (b)", "Answer - C", "उत्तर: (D)"
    let inlineAnswerIndex: number | null = null;
    let answerSource: any = 'UNRESOLVED';
    const ansMatch = rawBlock.match(/(?:Ans(?:wer)?|उत्तर)\s*[:\-\.]?\s*\(?([a-dA-D1-4])\)?/i);

    if (ansMatch) {
      const ansChar = ansMatch[1].toUpperCase();
      if (ansChar >= 'A' && ansChar <= 'D') {
        inlineAnswerIndex = ansChar.charCodeAt(0) - 65;
        answerSource = 'DOCUMENT_INLINE';
      } else if (ansChar >= '1' && ansChar <= '4') {
        inlineAnswerIndex = parseInt(ansChar, 10) - 1;
        answerSource = 'DOCUMENT_INLINE';
      }
      // Clean inline answer from stem
      stemText = stemText.replace(/(?:Ans(?:wer)?|उत्तर)\s*[:\-\.]?\s*\(?[a-dA-D1-4]\)?/gi, '').trim();
    }

    const cleanStem = cleanBrandingLeaks(normalizeMathInText(stemText));
    const issueFlags: QuestionIssueFlag[] = [];

    if (inlineAnswerIndex === null) {
      issueFlags.push('MISSING_ANSWER');
    }

    if (optionsList.length < 4) {
      issueFlags.push('MALFORMED_OPTIONS');
    }

    // Auto-detect topic & metadata
    const topic = autoDetectTopic(cleanStem, defaultTopic);
    const meta = extractSourceMetadata(rawBlock);

    // Compute bounding box
    const bbox = computeQuestionBoundingBox(
      pageObj,
      current.qNum,
      cleanStem,
      optionsList,
      questions.length % 6
    );

    const confidenceBreakdown = calculateConfidenceBreakdown({
      hasStem: cleanStem.length > 10,
      stemLength: cleanStem.length,
      optionsCount: optionsList.length,
      hasAnswer: inlineAnswerIndex !== null,
      answerSource,
      hasSource: Boolean(meta.examName || meta.year),
    });

    if (confidenceBreakdown.overallConfidence < 0.7) {
      issueFlags.push('LOW_OCR_CONFIDENCE');
    }

    let questionSubject: string;
    if (isAllSubjectsScope) {
      questionSubject = currentSectionSubject || inferSubjectFromText(cleanStem, examSubjects);
    } else {
      questionSubject = defaultSubject;
    }

    const draftItem: QuestionDraftItem = {
      id: `draft_${Date.now()}_${questions.length + 1}`,
      questionSetId: setId,
      sourceQuestionNumber: current.qNum,
      normalizedText: cleanStem,
      rawStem: stemText,
      options: optionsList,
      correctAnswer: inlineAnswerIndex,
      answerSource,
      topic,
      subject: questionSubject,
      difficulty: 'MEDIUM',
      status: issueFlags.length === 0 ? 'HUMAN_APPROVED' : 'NEEDS_REVIEW',
      issueFlags,
      confidenceBreakdown,
      sourcePage: sourcePageNum,
      sourceYear: meta.year,
      sourceShift: meta.shift,
      sourceExamName: meta.examName,
      provenance: 'UNVERIFIED_EXTRACTED',
      evidence: {
        bbox,
        pageNumber: sourcePageNum,
        rawSnippet: rawBlock.slice(0, 150),
        cropImageUrl: pageObj?.imageUrl,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    questions.push(draftItem);
  }

  // Detect duplicate questions within the extracted set
  for (let i = 0; i < questions.length; i++) {
    for (let j = i + 1; j < questions.length; j++) {
      if (isSimilarQuestion(questions[i].normalizedText, questions[j].normalizedText)) {
        if (!questions[i].issueFlags.includes('DUPLICATE_IN_DOCUMENT')) {
          questions[i].issueFlags.push('DUPLICATE_IN_DOCUMENT');
          questions[i].status = 'NEEDS_REVIEW';
        }
        if (!questions[j].issueFlags.includes('DUPLICATE_IN_DOCUMENT')) {
          questions[j].issueFlags.push('DUPLICATE_IN_DOCUMENT');
          questions[j].status = 'NEEDS_REVIEW';
        }
      }
    }
  }

  return questions;
}
