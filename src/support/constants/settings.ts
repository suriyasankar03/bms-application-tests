import path from 'node:path';

export const environment = process.env.BMS_ENV ?? 'dev';
if (environment !== 'dev' && environment !== 'uat') {
  throw new Error('BMS_ENV must be either dev or uat.');
}

const configuredLoginUrl = process.env.BMS_LOGIN_URL;
if (environment === 'uat' && !configuredLoginUrl) {
  throw new Error('Set BMS_LOGIN_URL in .env.uat to the UAT login URL.');
}

export const loginUrl = configuredLoginUrl ?? 'https://bms-dev.bayer.cn/login';
export const myStudiesUrl = new URL('/ibpworkbench/main/app/#/programs/my-studies', loginUrl).toString();

export function getGermplasmUrl(): string | undefined {
  const url = process.env.BMS_GERMPLASM_URL;
  if (!url) {
    return undefined;
  }
  if (new URL(url).origin !== new URL(loginUrl).origin) {
    throw new Error('BMS_GERMPLASM_URL and BMS_LOGIN_URL must use the same origin.');
  }
  return url;
}

export const authFile = path.resolve(
  __dirname,
  '../../../.auth',
  environment,
  'state.json'
);
