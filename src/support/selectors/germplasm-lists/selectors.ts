export const germplasmListsSelectors = {
  browseConfirm: '[data-test="treeTableOkButton"]',
  entriesTable: 'table[data-test="germplasmListTable"]:visible',
  entryCount: '[data-test="totalCount"]:visible'
} as const;
