/**
 * The code editor (CodeMirror) that fills the content area, and the document in it.
 * Xcode-like theme, switched live with the system light/dark appearance.
 * Other features change the document through loadDocument(), getText() and markSaved();
 * the editor mirrors filePath and edited into app state for the UI.
 * Highlighting comes from the file-type registry: to support a new language, see core/file-types.ts.
 * To add other editor behaviour (keymaps etc.), add it to extensionsFor() below.
 */
import { basicSetup, EditorView } from "codemirror";
import { Compartment, EditorState, type Extension, type Text } from "@codemirror/state";
import { xcodeDarkInit, xcodeLightInit } from "@uiw/codemirror-theme-xcode";
import { fileTypeFor } from "../core/file-types";
import { getState, setState } from "../core/state";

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
const language = new Compartment();

let view: EditorView;
/** The document as it is on disk; the editor is "edited" when it differs from this. */
let saved: Text;
/** Line ending of the file on disk, kept on save so a CRLF file stays CRLF. */
let lineBreak = "\n";

function syncEdited(doc: Text): void {
  const edited = !doc.eq(saved);
  if (edited !== getState().edited) setState({ edited });
}

/** Highlighting loads in the background; skipped if another file is showing by the time it arrives. */
async function setLanguage(path: string | null): Promise<void> {
  const load = path ? fileTypeFor(path).language : undefined;
  const extension = load ? await load() : [];
  if (getState().filePath === path) view.dispatch({ effects: language.reconfigure(extension) });
}

function extensionsFor(): Extension[] {
  return [
    basicSetup,
    layout,
    theme.of(darkMode.matches ? dark : light),
    language.of([]),
    EditorView.updateListener.of((u) => {
      if (u.docChanged) syncEdited(u.state.doc);
    }),
  ];
}

/** Shows a file. A fresh EditorState, so undo can't step back into the previous file. */
export function loadDocument(path: string | null, text: string): void {
  lineBreak = text.includes("\r\n") ? "\r\n" : "\n";
  view.setState(EditorState.create({ doc: text, extensions: extensionsFor() }));
  saved = view.state.doc;
  setState({ filePath: path, edited: false });
  setLanguage(path);
  view.focus();
}

/** The document's text, with the file's own line endings. */
export function getText(): string {
  return view.state.doc.sliceString(0, view.state.doc.length, lineBreak);
}

/** After a save: `text` is what was written. Typing during the save still counts as edited. */
export function markSaved(path: string, text: string): void {
  saved = view.state.toText(text);
  const renamed = path !== getState().filePath;
  setState({ filePath: path, edited: !view.state.doc.eq(saved) });
  if (renamed) setLanguage(path);
}

export function setupEditor(): void {
  view = new EditorView({ parent: document.querySelector<HTMLElement>(".editor-area")! });
  loadDocument(null, "");
  darkMode.addEventListener("change", (e) => {
    view.dispatch({ effects: theme.reconfigure(e.matches ? dark : light) });
  });
}
