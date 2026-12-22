// @ts-nocheck
import nds from "@notionhq/custom-blocks/nds.css?inline"
import local from "./index.css?inline"
import { useTheme } from "../sdk/react"
import { Whiteboard } from "./App"
import { useMockStore } from "./mockStore"
export const css = [nds, local]
export default function Demo() {
  const theme = useTheme()
  const store = useMockStore()
  return <div className="nds" data-display-mode={theme} style={{ height: "100%" }}><Whiteboard store={store} /></div>
}
