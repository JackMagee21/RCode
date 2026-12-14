/**
 * Every file type Quill knows: its extensions, Explorer icon and syntax highlighting.
 * To add a type, add one entry to `fileTypes`. For highlighting, install the
 * language package (e.g. `npm install @codemirror/lang-sql`) and import it lazily as
 * below, so it only loads when a file of that type is first opened.
 * Files that match no entry open as plain text with the plain file icon.
 */
import type { Extension } from "@codemirror/state";
import {
  File,
  FileBraces,
  FileCode,
  FileImage,
  FileJson,
  FileTerminal,
  FileText,
  FileType,
  type IconNode,
} from "lucide";

export type FileTypeInfo = {
  name: string;
  /** Lowercase, without the dot. */
  extensions: string[];
  /** Lucide file icon for the Explorer (line icons only, see CLAUDE.md section 6). */
  icon: IconNode;
  /** Loads the CodeMirror language. Leave out for no highlighting. */
  language?: () => Promise<Extension>;
};

export const fileTypes: FileTypeInfo[] = [
  {
    name: "TypeScript",
    extensions: ["ts", "mts", "cts"],
    icon: FileCode,
    language: () => import("@codemirror/lang-javascript").then((m) => m.javascript({ typescript: true })),
  },
  {
    name: "TypeScript JSX",
    extensions: ["tsx"],
    icon: FileCode,
    language: () =>
      import("@codemirror/lang-javascript").then((m) => m.javascript({ typescript: true, jsx: true })),
  },
  {
    name: "JavaScript",
    extensions: ["js", "mjs", "cjs"],
    icon: FileCode,
    language: () => import("@codemirror/lang-javascript").then((m) => m.javascript()),
  },
  {
    name: "JavaScript JSX",
    extensions: ["jsx"],
    icon: FileCode,
    language: () => import("@codemirror/lang-javascript").then((m) => m.javascript({ jsx: true })),
  },
  {
    name: "JSON",
    extensions: ["json", "jsonc"],
    icon: FileJson,
    language: () => import("@codemirror/lang-json").then((m) => m.json()),
  },
  {
    name: "HTML",
    extensions: ["html", "htm"],
    icon: FileCode,
    language: () => import("@codemirror/lang-html").then((m) => m.html()),
  },
  {
    name: "CSS",
    extensions: ["css"],
    icon: FileBraces,
    language: () => import("@codemirror/lang-css").then((m) => m.css()),
  },
  {
    name: "Markdown",
    extensions: ["md", "markdown"],
    icon: FileText,
    language: () => import("@codemirror/lang-markdown").then((m) => m.markdown()),
  },
  {
    name: "Python",
    extensions: ["py"],
    icon: FileCode,
    language: () => import("@codemirror/lang-python").then((m) => m.python()),
  },
  {
    name: "Rust",
    extensions: ["rs"],
    icon: FileCode,
    language: () => import("@codemirror/lang-rust").then((m) => m.rust()),
  },
  { name: "Shell Script", extensions: ["sh", "zsh", "bash"], icon: FileTerminal },
  { name: "Plain Text", extensions: ["txt", "log"], icon: FileText },
  { name: "Font", extensions: ["ttf", "otf", "woff", "woff2"], icon: FileType },
  { name: "Image", extensions: ["png", "jpg", "jpeg", "gif", "svg", "webp", "ico", "icns"], icon: FileImage },
];

const plainFile: FileTypeInfo = { name: "File", extensions: [], icon: File };

const byExtension = new Map(fileTypes.flatMap((type) => type.extensions.map((ext) => [ext, type] as const)));

/** The type of a file, from the extension of its name or path. */
export function fileTypeFor(path: string): FileTypeInfo {
  const name = path.split(/[/\\]/).pop()!;
  const dot = name.lastIndexOf(".");
  // dot > 0: a dotfile like ".gitignore" has no extension.
  return (dot > 0 && byExtension.get(name.slice(dot + 1).toLowerCase())) || plainFile;
}
