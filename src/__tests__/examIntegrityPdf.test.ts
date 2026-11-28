import { describe, it, expect } from 'vitest';
import { downloadMockPaperPDF } from '../utils/pdfExport';
import { MockTest } from '../types/exam';

const dummyTest: MockTest = {
  id: 'test-integrity-pdf',
  title: 'RRB NTPC Security Verification Paper',
  examType: 'rrb_ntpc',
  description: 'Integrity check',
  durationMinutes: 90,
  totalMarks: 2,
  marksPerQuestion: 1,
  negativeMark: 0.33,
  sections: ['General Awareness'],
  questions: [
    {
      id: 'sec-q1',
      section: 'General Awareness',
      questionText: 'What is the chemical formula of ozone?',
      options: ['O2', 'O3', 'CO2', 'H2O'],
      correctAnswer: 1, // B (O3)
      explanation: 'Ozone is a triatomic molecule consisting of three oxygen atoms (O3).',
    },
    {
      id: 'sec-q2',
      section: 'General Awareness',
      questionText: 'Which planet is known as the Red Planet?',
      options: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
      correctAnswer: 1, // B (Mars)
      explanation: 'Mars appears reddish because of iron oxide on its surface.',
    },
  ],
  createdAt: new Date().toISOString(),
};

describe('Exam Integrity & PDF Export Security', () => {
  it('strictly excludes answer keys and explanations when downloaded during an active exam attempt', () => {
    // Intercept window.open or inspect the generated HTML string
    // In our implementation, downloadMockPaperPDF accepts { includeSolutions: false }
    let capturedHtml = '';
    const originalOpen = window.open;
    window.open = (() => ({
      document: {
        open: () => {},
        write: (html: string) => {
          capturedHtml = html;
        },
        close: () => {},
      },
    })) as any;

    try {
      // In-exam mode: solutions must NOT be disclosed
      downloadMockPaperPDF(dummyTest, { includeSolutions: false });

      expect(capturedHtml).toContain('RRB NTPC Security Verification Paper');
      expect(capturedHtml).toContain('What is the chemical formula of ozone?');
      expect(capturedHtml).toContain('Which planet is known as the Red Planet?');

      // Crucial: No answer key table or solutions allowed
      expect(capturedHtml).not.toContain('PART II: OFFICIAL ANSWER KEY');
      expect(capturedHtml).not.toContain('Quick Answer Key');
      expect(capturedHtml).not.toContain('Ozone is a triatomic molecule');
      expect(capturedHtml).not.toContain('Mars appears reddish');
      expect(capturedHtml).not.toContain('<table class="key-table">');
      expect(capturedHtml).not.toContain('class="solution-block"');
      expect(capturedHtml).not.toContain('class="solutions-container"');
      expect(capturedHtml).toContain('Solutions hidden during exam');
    } finally {
      window.open = originalOpen;
    }
  });

  it('includes complete answer keys and explanations when downloaded post-exam', () => {
    let capturedHtml = '';
    const originalOpen = window.open;
    window.open = (() => ({
      document: {
        open: () => {},
        write: (html: string) => {
          capturedHtml = html;
        },
        close: () => {},
      },
    })) as any;

    try {
      // Post-exam / Results view mode
      downloadMockPaperPDF(dummyTest, { includeSolutions: true });

      expect(capturedHtml).toContain('PART II: OFFICIAL ANSWER KEY');
      expect(capturedHtml).toContain('Quick Answer Key');
      expect(capturedHtml).toContain('Ozone is a triatomic molecule');
      expect(capturedHtml).toContain('Mars appears reddish');
      expect(capturedHtml).toContain('key-table');
      expect(capturedHtml).toContain('solution-block');
    } finally {
      window.open = originalOpen;
    }
  });
});
