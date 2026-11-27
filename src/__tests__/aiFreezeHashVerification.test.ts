import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as crypto from 'crypto';
import * as path from 'path';

function computeSha256(filePath: string): string {
  const fileBuffer = fs.readFileSync(filePath);
  const hashSum = crypto.createHash('sha256');
  hashSum.update(fileBuffer);
  return hashSum.digest('hex').toUpperCase();
}

describe('AI Generation Freeze Invariant Verification', () => {
  // Baseline cryptographic hashes captured in docs/AI_GENERATION_FREEZE.md
  const EXPECTED_HASHES: Record<string, string> = {
    'src/services/ai/aiService.ts': 'A9334D9A711896DD1E82397CEAF396F875D80F4F09B9C704EAE9E69B8D0B08A2',
    'src/services/ai/examPrompts.ts': '7994D1309250716226B06DE5EA43291D6DB0C29A4D05117A337DDF0921EFCF6F',
    'src/types/ai.ts': 'F5EEA7A617B0396FCFC42C9E937285D488F9E0D7C67FC196682DA4BD68A96393',
    'src/components/generator/ExamGeneratorModal.tsx': '16B0453F05C3CCDC81DB34B03D6B2AAC8694948FFB604E3059E719EA53C313D4',
    'src/services/ocr/documentParser.ts': 'D7E9573AA6A7DC9B234833516E03C130E847A199D93F7F7814586EDA4F90CDD1',
  };

  for (const [relPath, expectedHash] of Object.entries(EXPECTED_HASHES)) {
    it(`verifies ${relPath} remains strictly unchanged and matches frozen baseline hash`, () => {
      const fullPath = path.resolve(process.cwd(), relPath);
      expect(fs.existsSync(fullPath)).toBe(true);

      const actualHash = computeSha256(fullPath);
      expect(actualHash).toBe(expectedHash);
    });
  }
});
