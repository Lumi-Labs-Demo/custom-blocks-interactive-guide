// @ts-nocheck
import nds from "@notionhq/custom-blocks/nds.css?inline"
import local from "./index.css?inline"
import data from "../data/crm.json"
import { loadRows } from "../sdk/host"
import { App } from "./App"
loadRows(data)
export const css = [nds, local]
export default function Demo() { return <App /> }
