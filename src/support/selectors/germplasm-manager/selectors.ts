export const germplasmManagerSelectors = {
  gidLink: (gid: string) => `[data-test="gidLink-${gid}"]`,
  totalCount: '[data-test="totalCount"]',
  firstGidLink: 'table tbody [data-test^="gidLink-"]',
  otherGidLink: (gid: string) =>
    `table tbody [data-test^="gidLink-"]:not([data-test="gidLink-${gid}"])`
} as const;
