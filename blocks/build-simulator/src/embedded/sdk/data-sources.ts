// @ts-nocheck
export const NotionDataSource = {
  fromKey(key: string) { return { type: "data_source_key", dataSourceKey: key, key, createQuery: (args?: any) => ({ source: key, args: args ?? {} }) } },
}
