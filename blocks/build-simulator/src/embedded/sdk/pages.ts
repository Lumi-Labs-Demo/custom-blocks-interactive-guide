// @ts-nocheck
import { createRow, pageData, pageRef } from "./host"
export class NotionPage { static fromKey(key: string) { return { target: { pageKey: key } } } }
export async function createPage({ parent, properties }: any) {
  const source = parent?.dataSourceKey ?? parent?.key
  const row = createRow(source, properties)
  return { status: "success", page: pageRef(source, row), data: pageData(row) }
}
