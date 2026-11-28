import { ConfidenceBreakdown, DocumentPage, RawVisualItem } from './types';

/**
 * Normalizes math symbols in raw text into LaTeX friendly representations
 * while strictly preserving Devanagari / Hindi Unicode and English text.
 */
export function normalizeMathInText(text: string): string {
  if (!text) return '';

  // Mask dates first (e.g. 25/05/2022, 17/01/2024) to avoid turning them into math fractions
  const datePlaceholders: string[] = [];
  const withDatesMasked = text.replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, (match) => {
    datePlaceholders.push(match);
    return `___DATE_PH_${datePlaceholders.length - 1}___`;
  });

  const normalized = withDatesMasked
    .replace(/\b([a-zA-Z0-9]+)\^2\b/g, '$1^2')
    .replace(/\b(\d+)\/(\d+)\b/g, '$$$1/$2$$')
    .replace(/±/g, '\\pm ')
    .replace(/×/g, '\\times ')
    .replace(/÷/g, '\\div ')
    .replace(/√(\d+)/g, '\\sqrt{$1}')
    .replace(/°/g, '^\\circ ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Restore masked dates
  return normalized.replace(/___DATE_PH_(\d+)___/g, (_, idx) => datePlaceholders[Number(idx)] || '');
}

/**
 * Strips branding leaks, teacher names, promotional text, and social links
 * from question stems and options without deleting numeric option answers.
 */
export function cleanBrandingLeaks(text: string): string {
  if (!text) return '';
  return text
    .replace(/^Maths\s+by\s+(?:[A-Za-z\s]+sir\s*)?/i, '')
    .replace(/Maths\s+by\s+[A-Za-z\s]+(?:sir)?/gi, '')
    .replace(/Selected\s+gaS\s+Selection\s+fnyk,axs/gi, '')
    .replace(/gaS\s+fnyk,axs\s+Selected\s+Selection/gi, '')
    .replace(/Join\s+Telegram[\s\-]*(?:Maths\s+by\s+[A-Za-z\s]+)?/gi, '')
    .replace(/\([A-Za-z\s]*Inspector[A-Za-z\s]*\)/gi, '')
    .trim();
}

/**
 * Calculates multi-factor confidence breakdown for question extraction based on actual evidence.
 * Does not artificially assign 98% to damaged or incomplete questions.
 */
export function calculateConfidenceBreakdown(params: {
  hasStem: boolean;
  stemLength: number;
  optionsCount: number;
  hasAnswer: boolean;
  answerSource?: string;
  hasSource?: boolean;
  isCrossPage?: boolean;
}): ConfidenceBreakdown {
  const layoutConfidence = params.isCrossPage ? 0.88 : 0.98;

  let questionConfidence = 0.98;
  if (!params.hasStem || params.stemLength < 10) {
    questionConfidence = 0.35;
  } else if (params.stemLength < 25) {
    questionConfidence = 0.75;
  }

  let optionConfidence = 0.98;
  if (params.optionsCount === 0) {
    optionConfidence = 0.20;
  } else if (params.optionsCount < 4) {
    optionConfidence = 0.70;
  }

  const sourceConfidence = params.hasSource ? 0.96 : 0.80;
  const answerConfidence = params.hasAnswer
    ? params.answerSource === 'DOCUMENT_INLINE'
      ? 0.98
      : 0.85
    : 0.0;

  // Weighted overall calculation: 40% question, 40% options, 10% layout, 10% source
  let overall =
    questionConfidence * 0.40 +
    optionConfidence * 0.40 +
    layoutConfidence * 0.10 +
    sourceConfidence * 0.10;

  if (params.optionsCount < 4 || params.stemLength < 15) {
    overall = Math.min(overall, 0.78);
  }
  if (!params.hasStem || params.optionsCount === 0) {
    overall = Math.min(overall, 0.35);
  }

  return {
    layoutConfidence: Math.round(layoutConfidence * 100) / 100,
    questionConfidence: Math.round(questionConfidence * 100) / 100,
    optionConfidence: Math.round(optionConfidence * 100) / 100,
    sourceConfidence: Math.round(sourceConfidence * 100) / 100,
    answerConfidence: Math.round(answerConfidence * 100) / 100,
    overallConfidence: Math.round(overall * 100) / 100,
  };
}

/**
 * Extracts source exam name, year, and shift from document header strings or question footers.
 */
export function extractSourceMetadata(text: string): {
  examName?: string;
  year?: number;
  shift?: string;
} {
  const result: { examName?: string; year?: number; shift?: string } = {};

  // Year detection (1990 - 2030)
  const yearMatch = text.match(/\b(199\d|20[0-3]\d)\b/);
  if (yearMatch) {
    result.year = parseInt(yearMatch[1], 10);
  }

  // Shift detection (Shift 1, Shift-2, Shift III, Morning shift, 1st shift)
  const shiftMatch = text.match(/\b(?:Shift[-:\s]*([1-3]|I{1,3})|(1st|2nd|3rd)\s*shift)\b/i);
  if (shiftMatch) {
    result.shift = shiftMatch[1] || shiftMatch[2];
  }

  // Exam name detection
  if (/RRB\s*(?:NTPC|Group\s*D|ALP|JE)/i.test(text)) {
    result.examName = 'RRB NTPC';
  } else if (/SSC\s*(?:CGL|CHSL|MTS|GD|CPO)/i.test(text)) {
    result.examName = 'SSC CGL';
  } else if (/IBPS|SBI|Banking/i.test(text)) {
    result.examName = 'IBPS PO';
  } else if (/WBPSC|WBCS/i.test(text)) {
    result.examName = 'WBPSC WBCS';
  }

  return result;
}

/**
 * Infers subject/topic from question text keywords.
 */
export function autoDetectTopic(text: string, defaultTopic: string = 'General'): string {
  const lower = text.toLowerCase();
  if (/\b(?:profit|loss|simple interest|compound interest|ratio|percentage|algebra|geometry|trigonometry|average|speed|distance|time and work|fraction|decimal|hcf|lcm|mensuration|equation|ক্ষুদ্রতম|বৃহত্তম|অনুপাত|শতকরা|লাভ|ক্ষতি|সুদ|গড়|গতিবেগ|লসাগু|গসাগু|পাটিগণিত|গণিত)\b|[0-9]+%|[0-9]+\s*[\+\-\*\/=]\s*[0-9]+/.test(lower)) {
    return 'Quantitative Aptitude';
  }
  if (/\b(?:syllogism|blood relation|direction|seating arrangement|analogy|series|coding|decoding|puzzle|odd one out|mirror image|dice|যুক্তি|সম্পর্ক)\b/.test(lower)) {
    return 'Reasoning Ability';
  }
  if (/\b(?:constitution|parliament|governor|fundamental rights|river|monsoon|battle of|mughal|treaty|finance commission|niti aayog|capital|currency|history|geography|science|physics|chemistry|biology|rajya sabha|lok sabha|রাজধানী|নদী|ইতিহাস|ভূগোল|সংবিধান|রাষ্ট্রপতি|বিজ্ঞান|মহাকাশ)\b/.test(lower)) {
    return 'General Awareness';
  }
  if (/\b(?:synonym|antonym|idiom|comprehension|grammatical|error detection|spelling|active passive|preposition|fill in the blank|sentence|voice change|narration|vocabulary|adjective|noun|verb|adverb|ইংরেজি)\b/.test(lower)) {
    return 'English Language';
  }
  return defaultTopic;
}

/**
 * Intelligently classifies question stem into an exam subject when Full Syllabus / All Subjects is selected.
 */
export function inferSubjectFromText(
  text: string,
  examSubjects: Array<{ name: string; slug: string }> = []
): string {
  const lower = text.toLowerCase();

  // 1. Math / Arithmetic / Quantitative Aptitude
  const isMath = /\b(?:profit|loss|simple interest|compound interest|ratio|proportion|percentage|average|speed|distance|time and work|fraction|decimal|hcf|lcm|mensuration|perimeter|area|volume|triangle|circle|algebra|equation|sum of|divided by|multiplied by|difference between|cost price|selling price|ক্ষুদ্রতম|বৃহত্তম|অনুপাত|শতকরা|লাভ|ক্ষতি|সুদ|গড়|গতিবেগ|নল|চৌবাচ্চা|লসাগু|গসাগু|পাটিগণিত|গণিত|বর্গমূল|ঘনমূল)\b|[0-9]+\s*[%°]|[0-9]+\s*[\+\-\*\/=]\s*[0-9]+|\\frac\{|\b\d+\s*:\s*\d+\b/.test(lower);
  if (isMath) {
    const mathSub = examSubjects.find((s) => /arithmetic|math|quant/i.test(s.name));
    return mathSub ? mathSub.name : 'Arithmetic';
  }

  // 2. English Language / English Composition / Verbal
  const isEnglish = /\b(?:synonym|antonym|idiom|phrase|one word substitution|spelling|misspelt|correctly spelt|fill in the blank|preposition|active voice|passive voice|direct speech|indirect speech|narration|sentence improvement|grammatical error|comprehension|passage|cloze test|opposite in meaning|closest in meaning|choose the correct word|ইংরেজি)\b/.test(lower);
  if (isEnglish) {
    const engSub = examSubjects.find((s) => /english/i.test(s.name));
    return engSub ? engSub.name : 'English Language';
  }

  // 3. Reasoning Ability / General Intelligence / Mental Ability
  const isReasoning = /\b(?:blood relation|direction|seating arrangement|syllogism|analogy|series|coding|decoding|puzzle|odd one out|mirror image|dice|cube|statement and conclusion|venn diagram|সম্পর্ক|যুক্তি)\b/.test(lower);
  if (isReasoning) {
    const resSub = examSubjects.find((s) => /reasoning|mental|intelligence/i.test(s.name));
    return resSub ? resSub.name : 'Reasoning Ability';
  }

  // 4. General Studies / General Awareness / Science / GK
  const isGS = /\b(?:constitution|parliament|governor|president|fundamental rights|river|monsoon|battle of|mughal|treaty|finance commission|niti aayog|capital|currency|history|geography|science|physics|chemistry|biology|rajya sabha|lok sabha|chandra|surya|earth|atmosphere|planet|unesco|olympics|rajya|supreme court|high court|রাজধানী|নদী|ইতিহাস|ভূগোল|সংবিধান|রাষ্ট্রপতি|বিজ্ঞান|মহাকাশ|নোবেল)\b/.test(lower);
  if (isGS) {
    const gsSub = examSubjects.find((s) => /general|gk|gs|science|history|studies|awareness/i.test(s.name));
    return gsSub ? gsSub.name : 'General Studies';
  }

  // Default fallback to exam subject (prioritizing General Studies / Awareness if available)
  if (examSubjects.length > 0) {
    const gs = examSubjects.find((s) => /general|studies|awareness/i.test(s.name));
    return gs ? gs.name : examSubjects[0].name;
  }
  return 'General Studies';
}

/**
 * Computes tight bounding box for a question based on raw page visual items or column layout.
 */
export function computeQuestionBoundingBox(
  page: DocumentPage | undefined,
  qNum: number,
  qStem: string,
  _options: { key: string; text: string }[] = [],
  fallbackIndexOnPage: number = 0
): [number, number, number, number] {
  const pWidth = page?.width || 800;
  const pHeight = page?.height || 1130;
  const colDivider = pWidth * 0.49;

  if (page?.rawItems && page.rawItems.length > 0) {
    const items = page.rawItems;
    // Look for starting marker: "Q.13", "13.", "13)", or "(13)"
    const qNumPattern = new RegExp(`(?:^|\\s)(?:Q\\.?\\s*${qNum}|${qNum}[\\.\\)]|\\(${qNum}\\))(?=\\s|$)`, 'i');

    let startIdx = items.findIndex((it) => qNumPattern.test(it.str.trim()));

    // Fallback: search for first 2-3 words of question stem
    if (startIdx === -1 && qStem) {
      const stemWords = qStem.trim().split(/\s+/).slice(0, 3).filter((w) => w.length > 3);
      if (stemWords.length > 0) {
        startIdx = items.findIndex((it) => stemWords.some((w) => it.str.toLowerCase().includes(w.toLowerCase())));
      }
    }

    if (startIdx !== -1) {
      const startItem = items[startIdx];
      const isCol2 = startItem.x >= colDivider;

      const nextQPattern = new RegExp(`(?:^|\\s)(?:Q\\.?\\s*\\d+|\\d+[\\.\\)]|\\(\\d+\\))(?=\\s|$)`, 'i');
      const collected: RawVisualItem[] = [startItem];

      for (let i = startIdx + 1; i < items.length; i++) {
        const item = items[i];
        const itemInSameCol = isCol2 ? item.x >= colDivider : item.x < colDivider;
        if (!itemInSameCol) continue;

        const trimmed = item.str.trim();
        if (nextQPattern.test(trimmed) && !trimmed.includes(`${qNum}`)) {
          break;
        }

        if (item.y > pHeight * 0.96) {
          break;
        }

        collected.push(item);
      }

      if (collected.length > 0) {
        const minX = Math.max(10, Math.min(...collected.map((it) => it.x)) - 10);
        const minY = Math.max(10, Math.min(...collected.map((it) => it.y)) - 10);
        const maxX = Math.min(pWidth - 10, Math.max(...collected.map((it) => it.x + it.width)) + 10);
        const maxY = Math.min(pHeight - 10, Math.max(...collected.map((it) => it.y + it.height)) + 10);

        if (maxX - minX > 50 && maxY - minY > 30) {
          return [Math.round(minX), Math.round(minY), Math.round(maxX), Math.round(maxY)];
        }
      }
    }
  }

  // Column-aware layout estimation fallback:
  const isCol2 = fallbackIndexOnPage >= 4;
  const colIndex = fallbackIndexOnPage % 4;
  const slotHeight = Math.min(220, (pHeight * 0.85) / 4);
  const topY = Math.round(pHeight * 0.05 + colIndex * slotHeight);
  const bottomY = Math.min(pHeight - 20, Math.round(topY + slotHeight - 10));

  const leftX = isCol2 ? Math.round(pWidth * 0.51) : 25;
  const rightX = isCol2 ? Math.round(pWidth - 25) : Math.round(pWidth * 0.49);

  return [leftX, topY, rightX, bottomY];
}

/**
 * Crops a bounding box region from a page image Data URL.
 */
export async function cropBoundingBoxFromImage(
  imageUrl: string,
  bbox: [number, number, number, number]
): Promise<string> {
  if (typeof document === 'undefined') return '';

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const [x1, y1, x2, y2] = bbox;
      const width = Math.max(20, x2 - x1);
      const height = Math.max(20, y2 - y1);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, x1, y1, width, height, 0, 0, width, height);
        const cropped = canvas.toDataURL('image/jpeg', 0.9);
        canvas.width = 0;
        canvas.height = 0;
        resolve(cropped);
      } else {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = imageUrl;
  });
}
