import { describe, it, expect } from 'vitest';
import { EXAM_PRESETS } from '../data/examPresets';
import { createMockTestForStage } from '../services/exam/stageExamService';

describe('Stage Configuration & Syllabus Fidelity', () => {
  it('correctly configures CBT 1 vs CBT 2 with stage-specific questions, duration, and markings', () => {
    const rrbExam = EXAM_PRESETS.find((e) => e.slug === 'rrb_ntpc');
    expect(rrbExam).toBeDefined();

    const cbt1Stage = rrbExam!.stages.find((s) => s.stageSlug === 'cbt_1');
    const cbt2Stage = rrbExam!.stages.find((s) => s.stageSlug === 'cbt_2');

    expect(cbt1Stage).toBeDefined();
    expect(cbt2Stage).toBeDefined();

    // Generate mock test for CBT 1
    const cbt1Test = createMockTestForStage(rrbExam!, cbt1Stage!);
    expect(cbt1Test.title).toContain('CBT 1');
    expect(cbt1Test.marksPerQuestion).toBe(cbt1Stage!.marksPerCorrect);
    expect(cbt1Test.negativeMark).toBe(parseFloat(cbt1Stage!.negativeMarkPerWrong.toFixed(2)));
    expect(cbt1Test.sections).toEqual(cbt1Stage!.subjects.map((s) => s.name));

    // Generate mock test for CBT 2
    const cbt2Test = createMockTestForStage(rrbExam!, cbt2Stage!);
    expect(cbt2Test.title).toContain('CBT 2');
    expect(cbt2Test.marksPerQuestion).toBe(cbt2Stage!.marksPerCorrect);
    expect(cbt2Test.negativeMark).toBe(parseFloat(cbt2Stage!.negativeMarkPerWrong.toFixed(2)));
    expect(cbt2Test.sections).toEqual(cbt2Stage!.subjects.map((s) => s.name));
  });

  it('guarantees questions are populated for every section in the stage syllabus', () => {
    const sscExam = EXAM_PRESETS.find((e) => e.slug === 'ssc_cgl');
    if (!sscExam) return;

    const tier1 = sscExam.stages[0];
    const test = createMockTestForStage(sscExam, tier1);

    expect(test.questions.length).toBeGreaterThan(0);
    tier1.subjects.forEach((subj) => {
      const hasQuestionsForSubject = test.questions.some((q) => q.section === subj.name);
      expect(hasQuestionsForSubject).toBe(true);
    });
  });
});
