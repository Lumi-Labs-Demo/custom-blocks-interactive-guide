// @ts-nocheck
import nds from "@notionhq/custom-blocks/nds.css?inline"
import local from "./index.css?inline"
import { App } from "./app"
export const css = [nds, local]
export default function Demo() { return <App /> }
