import { expect, test } from '../../../support/authenticated-test';
import { HomePage } from '../../../pages/home-page';
import { Sidebar } from '../../../pages/sidebar';
import { dismissUpgradeNotification } from '../../../upgrade-notification';
import type { Page } from '@playwright/test';

export type FilterableTab = {
  tab: string;
  nameFilter: string;
  extraSearchBy: string;
  newDialogTitle: string;
  newDialogFields: string[];
};

export const filterableTabs: FilterableTab[] = [
  {
    tab: 'Locations',
    nameFilter: 'Location Name',
    extraSearchBy: 'Abbreviation',
    newDialogTitle: 'Create Location',
    newDialogFields: ['name', 'abbreviation', 'locationType', 'latitude', 'longitude', 'altitude']
  },
  {
    tab: 'Breeding Methods',
    nameFilter: 'Method Name',
    extraSearchBy: 'Description',
    newDialogTitle: 'Create Breeding Method',
    newDialogFields: ['name', 'abbreviation', 'description', 'type', 'methodGroup', 'methodClass', 'snameTypeId']
  }
];

export const cropSettingsTabs = ['Locations', 'Breeding Methods', 'Germplasm Name Types', 'Parameters'];

export async function openCropSettingsTab(page: Page, tab: string) {
  await dismissUpgradeNotification(page);
  const home = new HomePage(page);
  await home.selectProgram();
  await home.launch();
  await new Sidebar(page).openTool('Crop Administration', 'Manage Crop Settings');
  const panel = page.getByRole('tabpanel');
  await page.getByRole('navigation').first().getByRole('link', { name: tab, exact: true }).click();
  if (tab !== 'Parameters') {
    await expect(panel.locator('tbody tr').first()).toBeVisible();
  }
  return panel;
}

export async function selectItemsPerPage(page: Page, size: string) {
  await page.locator('#itemsPerPage').selectOption(size);
}

export { expect, test };
