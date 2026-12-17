import type { Page } from '@playwright/test';

export class Sidebar {
  constructor(private readonly page: Page) {}

  async openTool(group: string, tool: string) {
    const section = this.page.getByRole('treeitem', { name: `Toggle ${group} ${group}` });
    if (await section.getAttribute('aria-expanded') !== 'true') {
      await section.getByRole('button', { name: `Toggle ${group}` }).click();
    }
    await this.page.getByRole('treeitem', { name: tool, exact: true }).click();
  }
}
