import type { Page } from '@playwright/test';
import { registerFeedbackDialogHandler } from '../util/utils';
import { Sidebar } from './sidebar';

export class ProgramSettingsPage {
  constructor(private readonly page: Page) {}

  async open(options: { autoHandleFeedback?: boolean } = {}) {
    if (options.autoHandleFeedback ?? true) await registerFeedbackDialogHandler(this.page);
    await new Sidebar(this.page).openTool('Program Administration', 'Manage Program Settings');
  }

  get feedbackDialog() {
    return this.page.getByRole('dialog').filter({ has: this.page.getByRole('heading', { name: 'Feedback' }) });
  }

  get feedbackDontShowAgain() {
    return this.feedbackDialog.getByRole('checkbox', { name: /don'?t show.*again/i });
  }

  get feedbackSubmit() {
    return this.feedbackDialog.getByRole('button', { name: /^(submit|ok)$/i });
  }

  get feedbackSkip() {
    return this.feedbackDialog.getByRole('button', { name: /^(cancel|close|skip|not now|no thanks)$/i });
  }

  get feedbackText() {
    return this.feedbackDialog.locator('textarea, input[type="text"]').first();
  }

  get crop() {
    return this.page.getByRole('textbox', { name: 'Crop' });
  }

  async openMembers() {
    await this.page.getByRole('link', { name: 'Members', exact: true }).click();
  }

  async openTab(name: string) {
    await this.page.getByRole('link', { name, exact: true }).click();
  }

  get deleteButton() {
    return this.page.locator('button:visible').filter({ hasText: /^\s*Delete\s*$/ });
  }

  get showAllUsersControl() {
    return this.page.getByText(/show all available users/i).first();
  }

  get tableRows() {
    return this.page.locator('table:visible tbody tr, [role="row"]:visible');
  }

  get membersHeading() {
    return this.page.getByRole('heading', { name: 'Program members' });
  }

  memberColumn(name: RegExp) {
    return this.page.getByRole('columnheader', { name });
  }
}
