import { testCrop, testProgram } from '../constants/test-data';

export type CropProgramTarget = {
  crop: string;
  program: string;
};

// Add the crop/program combinations to cover here. Each entry drives the tests
// in crop-program-selection.spec.ts. Override without editing code by setting
// BMS_TEST_TARGETS to a JSON array, e.g. [{"crop":"maize","program":"Demo"}].
const defaultTargets: CropProgramTarget[] = [];

function parseTargets(raw: string): CropProgramTarget[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every(item =>
    item && typeof item.crop === 'string' && typeof item.program === 'string')) {
    throw new Error('BMS_TEST_TARGETS must be a JSON array of { "crop": string, "program": string }.');
  }
  return parsed;
}

export function cropProgramTargets(): CropProgramTarget[] {
  if (process.env.BMS_TEST_TARGETS) {
    return parseTargets(process.env.BMS_TEST_TARGETS);
  }
  if (defaultTargets.length) {
    return defaultTargets;
  }
  return testCrop && testProgram ? [{ crop: testCrop, program: testProgram }] : [];
}
