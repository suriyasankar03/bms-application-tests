import { test } from '../../../support/authenticated-test';
import { cropProgramTargets } from '../../../support/fixtures/crop-program-fixture';
import { HomePage } from '../../../pages/home-page';

const targets = cropProgramTargets();

test.describe('Crop and program selection', () => {
  test.skip(!targets.length, 'No crop/program targets configured in the crop-program fixture, BMS_TEST_TARGETS, or BMS_TEST_CROP/BMS_TEST_PROGRAM.');

  for (const target of targets) {
    test.describe(`${target.crop} / ${target.program}`, () => {
      test('Home: studies, My Lists and modules map to their API responses', async ({ page }) => {
        test.setTimeout(180_000);
        const home = new HomePage(page);
        const selection = await home.selectProgram(target);

        await home.assertStudiesMapToUi(selection.studies);
        await home.openMyLists();
        await home.launch();
      });
    });
  }
});
