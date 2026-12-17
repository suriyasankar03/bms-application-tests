import type { Page } from '@playwright/test';
import { registerFeedbackDialogHandler } from '../util/utils';
import { Sidebar } from './sidebar';

export class ProgramSettingsPage {
  constructor(private readonly page: Page) {}

  async open() {
    await registerFeedbackDialogHandler(this.page);
    await new Sidebar(this.page).openTool('Program Administration', 'Manage Program Settings');
  }

  get crop() {
    return this.page.getByRole('textbox', { name: 'Crop' });
  }

  async openMembers() {
    await this.page.getByRole('link', { name: 'Members', exact: true }).click();
  }

  get membersHeading() {
    return this.page.getByRole('heading', { name: 'Program members' });
  }

  memberColumn(name: RegExp) {
    return this.page.getByRole('columnheader', { name });
  }
}
