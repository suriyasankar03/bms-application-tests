import { expect, test } from '../../../support/authenticated-test';
import { HomePage } from '../../../pages/home-page';
import { Sidebar } from '../../../pages/sidebar';
import { dismissUpgradeNotification } from '../../../upgrade-notification';
import type { Page } from '@playwright/test';

export type OntologyTab = {
  tab: string;
  nameFilter: string;
  defaultFilters: string[];
  extraSearchBy: string;
};

export const ontologyTabs: OntologyTab[] = [
  {
    tab: 'Variables',
    nameFilter: 'Variable Name',
    defaultFilters: ['Obsolete :: No', 'Variable Name :: All', 'Program Favorite :: No'],
    extraSearchBy: 'Alias'
  },
  { tab: 'Properties', nameFilter: 'Property Name', defaultFilters: ['Property Name :: All'], extraSearchBy: 'Description' },
  { tab: 'Methods', nameFilter: 'Method Name', defaultFilters: ['Method Name :: All'], extraSearchBy: 'Description' },
  { tab: 'Scales', nameFilter: 'Scale Name', defaultFilters: ['Scale Name :: All'], extraSearchBy: 'Description' }
];

export async function openOntologyTab(page: Page, tab: string) {
  await dismissUpgradeNotification(page);
  const home = new HomePage(page);
  await home.selectProgram();
  await home.launch();
  await new Sidebar(page).openTool('Crop Administration', 'Manage Ontologies');
  await page.getByRole('link', { name: tab, exact: true }).click();
  const panel = page.getByRole('tabpanel');
  await expect(panel.locator('tbody tr').first()).toBeVisible();
  return panel;
}

export const tabNames = ontologyTabs.map(({ tab }) => tab);

export { expect, test };
