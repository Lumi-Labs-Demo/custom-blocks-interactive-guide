// @ts-nocheck
import nds from "@notionhq/custom-blocks/nds.css?inline"
import local from "./index.css?inline"
import chart from "./orgchart.css?inline"
import { useTheme } from "../sdk/react"
import { OrgChart } from "./OrgChart"
import { MOCK_PEOPLE } from "./mockData"
export const css = [nds, local, chart]
export default function Demo() { return <OrgChart data={{ status: "ready", people: MOCK_PEOPLE }} theme={useTheme()} /> }
