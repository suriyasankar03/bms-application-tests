import { expect, type Page } from '@playwright/test';
import { myStudiesUrl } from '../support/constants/settings';
import { testCrop, testProgram } from '../support/constants/test-data';
import { LoginPage } from './login-page';

type HomeProgram = {
  name: string;
  crop: string;
  uniqueID: string;
};

type HomeTool = {
  name: string;
  nameTranslationKey: string;
};

type ApiResult = { value: unknown } | { error: unknown };

export type HomeSelection = {
  cropName: string;
  program: HomeProgram;
  studies: unknown[];
};

function captureApiResponse(page: Page, pathname: (value: string) => boolean): Promise<ApiResult> {
  return page.waitForResponse(response =>
    pathname(new URL(response.url()).pathname) &&
    response.request().method() === 'GET'
  ).then(async response => {
    if (!response.ok()) {
      return { error: new Error(`API request returned HTTP ${response.status()}.`) };
    }
    try {
      return { value: await response.json() };
    } catch (error) {
      return { error };
    }
  }).catch(error => ({ error }));
}

function responseValue(result: ApiResult, route: string): unknown {
  if ('error' in result) {
    throw new Error(`Could not read the ${route} API response: ${String(result.error)}`);
  }
  return result.value;
}

function isHomeProgram(value: unknown): value is HomeProgram {
  return !!value && typeof value === 'object' &&
    'name' in value && typeof value.name === 'string' &&
    'crop' in value && typeof value.crop === 'string' &&
    'uniqueID' in value && typeof value.uniqueID === 'string';
}

function isHomeTool(value: unknown): value is HomeTool {
  return !!value && typeof value === 'object' &&
    'name' in value && typeof value.name === 'string' &&
    'nameTranslationKey' in value && typeof value.nameTranslationKey === 'string';
}

export class HomePage {
  constructor(private readonly page: Page) {}

  async selectProgram(target: { crop?: string; program?: string } = {}): Promise<HomeSelection> {
    const requestedCrop = target.crop ?? testCrop;
    const requestedProgram = target.program ?? testProgram;
    const cropResponse = captureApiResponse(this.page, pathname => pathname === '/bmsapi/crop/list');
    const programsResponse = captureApiResponse(this.page, pathname => pathname === '/bmsapi/programs');
    const lastProgramResponse = captureApiResponse(this.page, pathname => pathname === '/bmsapi/my-program-usage/last');
    const studiesResponse = captureApiResponse(this.page, pathname =>
      pathname.startsWith('/bmsapi/crops/') && pathname.endsWith('/my-studies')
    );

    await this.page.goto(myStudiesUrl);
    await new LoginPage(this.page).waitForSignIn(30_000);

    const cropData = responseValue(await cropResponse, '/bmsapi/crop/list');
    const programsData = responseValue(await programsResponse, '/bmsapi/programs');
    const lastProgramData = responseValue(await lastProgramResponse, '/bmsapi/my-program-usage/last');
    if (!Array.isArray(cropData) || !Array.isArray(programsData) ||
      !lastProgramData || typeof lastProgramData !== 'object' ||
      !('name' in lastProgramData) || typeof lastProgramData.name !== 'string' ||
      !('crop' in lastProgramData) || typeof lastProgramData.crop !== 'string') {
      throw new Error('Home API responses did not include valid crop, program, and last-used program data.');
    }

    const cropNames = cropData.filter((crop): crop is string => typeof crop === 'string');
    const programs = programsData.filter(isHomeProgram);
    const cropName = requestedCrop ?? lastProgramData.crop;
    const programsForCrop = programs.filter(program => program.crop === cropName);
    const program = requestedProgram
      ? programsForCrop.find(candidate => candidate.name === requestedProgram)
      : programsForCrop.find(candidate => candidate.name === lastProgramData.name) ?? programsForCrop[0];

    if (!cropNames.includes(cropName)) {
      throw new Error(`Crop "${cropName}" from the Home API response is not present in the crop list response.`);
    }
    if (!program) {
      throw new Error(`No program in the programs API response matches crop "${cropName}"${requestedProgram ? ` and name "${requestedProgram}"` : ''}.`);
    }

    await this.page.locator('#cropDropdown input').click();
    const cropOptions = this.page.getByRole('listbox', { name: 'Options list' }).getByRole('option');
    await expect(cropOptions.first()).toBeVisible();
    const displayedCrops = (await cropOptions.allTextContents()).map(name => name.trim()).filter(Boolean);
    expect(displayedCrops).toEqual(expect.arrayContaining(cropNames));
    await cropOptions.getByText(cropName, { exact: true }).click();

    await this.page.locator('#programDropdown input').click();
    const programOptions = this.page.getByRole('listbox', { name: 'Options list' }).getByRole('option');
    await expect(programOptions.first()).toBeVisible();
    const displayedPrograms = (await programOptions.allTextContents()).map(name => name.trim()).filter(Boolean);
    expect(displayedPrograms).toEqual(expect.arrayContaining([program.name]));
    expect(programsForCrop.map(candidate => candidate.name)).toEqual(expect.arrayContaining(displayedPrograms));
    await programOptions.getByText(program.name, { exact: true }).first().click();

    const studies = responseValue(await studiesResponse, '/bmsapi/crops/{crop}/my-studies');
    if (!Array.isArray(studies)) {
      throw new Error('The Home studies API response was not a result array.');
    }
    return { cropName, program, studies };
  }

  async assertStudiesMapToUi(studies: unknown[]) {
    if (!studies.length) {
      await expect(this.page.getByRole('cell', { name: 'No records found' })).toBeVisible();
      return;
    }

    const rows = this.page.locator('table tbody tr');
    for (const study of studies) {
      if (!study || typeof study !== 'object') {
        throw new Error('The Home studies API returned a result that was not an object.');
      }
      const studyName = Object.entries(study).find(([key, value]) =>
        /study.*name|name.*study/i.test(key) && typeof value === 'string'
      )?.[1];
      if (typeof studyName !== 'string') {
        throw new Error('A Home studies API result did not contain a study name field.');
      }
      await expect(rows.filter({ hasText: studyName })).toBeVisible();
    }
  }

  async openMyLists() {
    const listsResponse = captureApiResponse(this.page, pathname =>
      pathname.startsWith('/bmsapi/crops/') && pathname.endsWith('/germplasm-lists/my-lists')
    );
    await this.page.getByRole('link', { name: 'My Lists', exact: true }).click();
    const payload = responseValue(await listsResponse, '/bmsapi/crops/{crop}/germplasm-lists/my-lists');
    if (!Array.isArray(payload)) {
      throw new Error('The Home My Lists API response was not a result array.');
    }

    if (!payload.length) {
      await expect(this.page.getByRole('cell', { name: 'No records found' })).toBeVisible();
      return [];
    }

    const rows = this.page.locator('table tbody tr');
    for (const list of payload) {
      if (!list || typeof list !== 'object' || !('name' in list) || typeof list.name !== 'string') {
        throw new Error('A Home My Lists API result did not contain a list name.');
      }
      await expect(rows.filter({ hasText: list.name })).toBeVisible();
    }
    return payload;
  }

  async launch() {
    const toolsResponse = captureApiResponse(this.page, pathname => pathname === '/bmsapi/tools');
    await this.page.getByRole('button', { name: 'Launch', exact: true }).click();
    const payload = responseValue(await toolsResponse, '/bmsapi/tools');
    if (!Array.isArray(payload)) {
      throw new Error('The modules API response was not a result array.');
    }
    const tools = payload.filter(isHomeTool);
    if (tools.length !== payload.length) {
      throw new Error('A module API result did not contain a name and translation key.');
    }
    for (const tool of tools) {
      await expect(this.page.getByRole('treeitem').filter({ hasText: tool.name }).first()).toBeVisible();
    }
    return tools;
  }
}
