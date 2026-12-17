export const testCrop = process.env.BMS_TEST_CROP ?? 'maize';
export const testProgram = process.env.BMS_TEST_PROGRAM ?? 'BMS Demo Program';
export const testGid = process.env.BMS_TEST_GID ?? '1';
export const testName = process.env.BMS_TEST_NAME ?? '1WR31GgROCgJ1f';
export const testUnknownGid = process.env.BMS_TEST_UNKNOWN_GID ?? '99999999';
export const testUnknownGid2 = process.env.BMS_TEST_UNKNOWN_GID_2 ?? '99999998';
export const testAnalysisFolder = process.env.BMS_TEST_ANALYSIS_FOLDER ?? 'Templates';
export const testAnalysisStudy = process.env.BMS_TEST_ANALYSIS_STUDY ?? 'Basic Trial Template';

export const nonNumericValue = 'a';
export const invalidValue = 'invalid';
export const invalidGidRange = { from: '5', to: '1' } as const;
export const unknownGermplasmPrefix = 'no-such-germplasm-';
export const unknownListPrefix = 'no-such-list-';
export const unknownStudyPrefix = 'no-such-study-';
export const missingValuePrefix = 'missing-';