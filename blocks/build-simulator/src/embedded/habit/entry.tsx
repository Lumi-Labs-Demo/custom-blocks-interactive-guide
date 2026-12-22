// @ts-nocheck
import nds from "@notionhq/custom-blocks/nds.css?inline"
import local from "./index.css?inline"
import styles from "./styles.css?inline"
import { useTheme } from "../sdk/react"
import { App } from "./App"
import { useMockStore } from "./mockStore"
export const css = [nds, local, styles]
export default function Demo() {
  const theme = useTheme()
  const store = useMockStore({ empty: false, failWrites: false, many: false })
  return <div className="nds ht-shell" data-display-mode={theme}><App store={store} /></div>
}
