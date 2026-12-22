// @ts-nocheck
import nds from "@notionhq/custom-blocks/nds.css?inline"
import scroll from "@notionhq/custom-blocks/scrollbars.css?inline"
import local from "./index.css?inline"
import data from "../data/marketing.json"
import { loadRows } from "../sdk/host"
import { App } from "./app"
loadRows(data)
export const css = [nds, scroll, local]
export default function Demo() { return <App /> }
