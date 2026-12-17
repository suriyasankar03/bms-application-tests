import { expect, type Page } from '@playwright/test';
import { getGermplasmUrl, myStudiesUrl } from '../support/constants/settings';
import { testCrop, testProgram } from '../support/constants/test-data';
import { germplasmManagerSelectors } from '../support/selectors/germplasm-manager/selectors';
import { addSearchFilter } from '../util/utils';
import { dismissUpgradeNotification } from '../upgrade-notification';
import { Filters } from './filters';
import { LoginPage } from './login-page';

export class GermplasmManagerPage {
  readonly filters: Filters;

  constructor(private readonly page: Page) {
    this.filters = new Filters(page);
  }

  async goto() {
    const url = getGermplasmUrl();
    const heading = this.page.getByRole('heading', { name: 'Manage Germplasm' });
    const launch = this.page.getByRole('button', { name: 'Launch', exact: true });
    if (url) {
      await this.page.goto(url);
      await expect(heading.or(launch)).toBeVisible();
      if (await launch.isVisible()) {
        await this.page.goto(url);
      }
    } else {
      await this.page.goto(myStudiesUrl);
      await new LoginPage(this.page).waitForSignIn(30_000);
      await this.page.locator('#cropDropdown input').click();
      await this.page.getByRole('option', { name: testCrop, exact: true }).first().click();
      await this.page.locator('#programDropdown input').click();
      await this.page.getByRole('option', { name: testProgram, exact: true }).first().click();
      await launch.click();
    }
    await expect(heading).toBeVisible();
  }

  async prepare() {
    await dismissUpgradeNotification(this.page);
    await this.goto();
  }

  gidLink(gid: string) {
    return this.page.locator(germplasmManagerSelectors.gidLink(gid));
  }

  row(gid: string) {
    return this.page.locator('table tbody tr').filter({ has: this.gidLink(gid) });
  }

  get totalCount() {
    return this.page.locator(germplasmManagerSelectors.totalCount).first();
  }

  get selectedCount() {
    return this.page.locator('[jhitranslate="common.selected"] + span');
  }

  get firstGidLink() {
    return this.page.locator(germplasmManagerSelectors.firstGidLink).first();
  }

  pagination(direction: 'Next' | 'Previous') {
    return this.page.getByRole('link', { name: direction, exact: true });
  }

  async selectGid(gid: string, name: string) {
    await this.filters.gid(gid);
    await expect(this.totalCount).toHaveText('1');
    await expect(this.row(gid)).toContainText(name);
    await this.row(gid).getByRole('checkbox').check();
  }

  async otherGermplasm(gid: string) {
    const link = this.page.locator(germplasmManagerSelectors.otherGidLink(gid)).first();
    await expect(link).toBeVisible();
    const otherGid = (await link.innerText()).trim();
    const name = (await link.locator('xpath=ancestor::tr').getByRole('cell').nth(2).innerText()).trim();
    return { gid: otherGid, name };
  }

  async selectList(listName: string) {
    await addSearchFilter(this.page, 'Germplasm List');
    await this.filters.button('Germplasm List').click();
    const browser = this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: 'Browse for lists' })
    });
    await browser.getByRole('row').filter({
      has: this.page.getByRole('cell', { name: listName, exact: true })
    }).click();
    await browser.locator('button').filter({ hasText: /^Ok$/ }).click();
    await expect(this.filters.button('Germplasm List')).toContainText(listName);
  }

  async openAction(name: string) {
    await this.page.getByRole('button', { name: 'Actions', exact: true }).click();
    await this.page.getByRole('button', { name, exact: true }).click();
  }

  async createList(name: string, description: string) {
    await this.openAction('Create new list');
    const dialog = this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: 'Save list' })
    });
    await dialog.getByText('Program Lists', { exact: true }).click();
    await dialog.getByRole('textbox', { name: 'List name' }).fill(name);
    await dialog.getByRole('textbox', { name: 'Description' }).fill(description);
    await dialog.getByRole('button', { name: /Save/ }).click();
    await expect(dialog).toBeHidden();
  }

  async addToList(name: string) {
    await this.openAction('Add to existing list');
    const dialog = this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: 'Add entries to list' })
    });
    const list = dialog.getByRole('row').filter({
      has: this.page.getByRole('cell', { name, exact: true })
    });
    await expect(list).toBeVisible();
    await list.click();
    await dialog.getByRole('button', { name: /Add/ }).click();
    const confirmation = this.page.getByRole('dialog').filter({
      hasText: `Are you sure you want to add entries to list ${name}?`
    });
    await expect(confirmation).toBeVisible();
    await confirmation.getByRole('button', { name: /Confirm/ }).click();
    await expect(dialog).toBeHidden();
  }
}
