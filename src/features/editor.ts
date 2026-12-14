/**
 * The code editor (CodeMirror) that fills the content area.
 * Xcode-like theme, switched live with the system light/dark appearance.
 * To add editor behaviour (languages, keymaps), add an extension to `extensions` below.
 */
import { basicSetup, EditorView } from "codemirror";
import { Compartment } from "@codemirror/state";
import { xcodeDarkInit, xcodeLightInit } from "@uiw/codemirror-theme-xcode";

// Theme colours come from the CLAUDE.md design tokens, so the editor matches the app chrome.
const settings = {
  background: "var(--bg-content)",
  gutterBackground: "var(--bg-content)",
  gutterForeground: "var(--text-tertiary)",
  gutterBorder: "transparent",
  caret: "var(--accent)",
  selection: "var(--bg-selected)",
  fontFamily: "var(--font-mono)",
  fontSize: "var(--text-code)",
};
const light = xcodeLightInit({ settings });
const dark = xcodeDarkInit({ settings });

const layout = EditorView.theme({
  "&": { flex: "1", minHeight: "0" },
  "&.cm-focused": { outline: "none" },
  ".cm-content, .cm-gutters": { lineHeight: "1.5" },
});

const darkMode = matchMedia("(prefers-color-scheme: dark)");
const theme = new Compartment();

export function setupEditor(): EditorView {
  const view = new EditorView({
    parent: document.querySelector<HTMLElement>(".editor-area")!,
    extensions: [basicSetup, layout, theme.of(darkMode.matches ? dark : light)],
  });
  darkMode.addEventListener("change", (e) => {
    view.dispatch({ effects: theme.reconfigure(e.matches ? dark : light) });
  });
  view.focus();
  return view;
}
