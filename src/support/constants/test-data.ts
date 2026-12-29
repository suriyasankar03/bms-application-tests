export const testCrop = process.env.BMS_TEST_CROP;
export const testProgram = process.env.BMS_TEST_PROGRAM;
export const testAnalysisFolder = process.env.BMS_TEST_ANALYSIS_FOLDER ?? 'Templates';
export const testAnalysisStudy = process.env.BMS_TEST_ANALYSIS_STUDY ?? 'Basic Trial Template';

export const nonNumericValue = 'a';
export const invalidValue = 'invalid';
export const unknownGermplasmPrefix = 'no-such-germplasm-';
export const unknownListPrefix = 'no-such-list-';
export const unknownStudyPrefix = 'no-such-study-';
export const missingValuePrefix = 'missing-';

export function unknownGids(count: number, knownValues: readonly (string | number)[]) {
  const knownIds = knownValues.map(Number).filter(Number.isSafeInteger);
  if (!knownIds.length) {
    throw new Error('Cannot generate an absent GID without numeric values from the API response.');
  }
  const first = Math.max(...knownIds) + 10_000;
  return Array.from({ length: count }, (_, index) => String(first + index));
}