import { test } from '../../../support/authenticated-test';
import { HomePage } from '../../../pages/home-page';

test('TC056: Home and modules: UI options and rows map to their API responses', async ({ page }) => {
  test.setTimeout(180_000);
  const home = new HomePage(page);
  const selection = await home.selectProgram();

  await home.assertStudiesMapToUi(selection.studies);
  await home.openMyLists();
  await home.launch();
});
