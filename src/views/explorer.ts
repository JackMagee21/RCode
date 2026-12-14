/**
 * The Explorer: a file tree of state.folderPath. Folders load their contents the
 * first time they're expanded; clicking a file opens it in the editor.
 * New File (⌥⌘N) asks for a name inline, in the folder last clicked (or the root).
 * To change which files are hidden, edit HIDDEN in src-tauri/src/lib.rs.
 */
import { invoke } from "@tauri-apps/api/core";
import { join } from "@tauri-apps/api/path";
import { message } from "@tauri-apps/plugin-dialog";
import { ChevronRight, File, FilePlus, Files, Folder } from "lucide";
import { getState, onStateChange } from "../core/state";
import { formatShortcut } from "../core/shortcuts";
import type { View } from "../core/view";
import { openPath } from "../features/open-file";
import { chooseFolder, openFolderShortcut } from "../features/open-folder";
import { showView } from "../features/sidebar";
import { emptyState } from "../ui/empty-state";
import { icon } from "../ui/icon";

type DirEntry = { name: string; path: string; isDir: boolean };
/** A folder's list of children in the tree; expand() shows it and waits until it's loaded. */
type Group = { element: HTMLElement; depth: number; expand(): Promise<void> };

export const newFileInFolderShortcut = { key: "N", mod: true, alt: true };

/** Every folder shown in the tree, by path. */
const groups = new Map<string, Group>();
/** Where New File puts its file: the folder last clicked, or the folder of the file last clicked. */
let targetDir: string | null = null;

async function addChildren(group: HTMLElement, dir: string, depth: number): Promise<void> {
  try {
    const entries = await invoke<DirEntry[]>("list_dir", { path: dir });
    group.append(...entries.map((entry) => treeNode(entry, dir, depth)));
  } catch (error) {
    group.append(emptyState(String(error))); // e.g. no permission to read the folder
  }
}

function rowFor(entry: DirEntry, depth: number): HTMLButtonElement {
  const row = document.createElement("button");
  row.className = "tree-row";
  row.dataset.path = entry.path;
  row.setAttribute("role", "treeitem");
  row.style.setProperty("--depth", String(depth));
  return row;
}

function nameLabel(text: string): HTMLElement {
  const name = document.createElement("span");
  name.className = "tree-name";
  name.textContent = text;
  return name;
}

function spacer(): HTMLElement {
  const el = document.createElement("span");
  el.className = "tree-spacer";
  return el;
}

function treeNode(entry: DirEntry, dir: string, depth: number): HTMLElement {
  const row = rowFor(entry, depth);

  if (!entry.isDir) {
    row.append(spacer(), icon(File), nameLabel(entry.name));
    row.classList.toggle("is-selected", entry.path === getState().filePath);
    row.addEventListener("click", () => {
      targetDir = dir;
      openPath(entry.path);
    });
    return row;
  }

  const chevron = icon(ChevronRight);
  chevron.classList.add("tree-chevron");
  row.append(chevron, icon(Folder), nameLabel(entry.name));
  row.setAttribute("aria-expanded", "false");

  const children = document.createElement("div");
  children.setAttribute("role", "group");
  children.hidden = true;
  let loading: Promise<void> | null = null;
  function setExpanded(expand: boolean): Promise<void> {
    children.hidden = !expand;
    row.setAttribute("aria-expanded", String(expand));
    if (expand) loading ??= addChildren(children, entry.path, depth + 1);
    return loading ?? Promise.resolve();
  }
  groups.set(entry.path, { element: children, depth: depth + 1, expand: () => setExpanded(true) });
  row.addEventListener("click", () => {
    targetDir = entry.path;
    setExpanded(row.getAttribute("aria-expanded") !== "true");
  });

  const node = document.createElement("div");
  node.append(row, children);
  return node;
}

/** Asks for a name inline. Resolves to the name, or null if cancelled (Escape or empty). */
function askForName(group: Group): Promise<string | null> {
  const row = document.createElement("div");
  row.className = "tree-row";
  row.style.setProperty("--depth", String(group.depth));
  const input = document.createElement("input");
  input.className = "tree-input";
  input.setAttribute("aria-label", "New file name");
  input.spellcheck = false;
  row.append(spacer(), icon(File), input);
  group.element.prepend(row);
  input.focus();

  return new Promise((resolve) => {
    const finish = (name: string | null) => {
      input.onblur = null;
      row.remove();
      resolve(name?.trim() || null);
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter") finish(input.value);
      if (e.key === "Escape") finish(null);
    };
    input.onblur = () => finish(input.value); // like VS Code: clicking away keeps what you typed
  });
}

/** Puts a new file's row among its sibling files, in A to Z order (folders stay first). */
function insertFileRow(group: Group, dir: string, name: string, path: string): void {
  const next = [...group.element.children].find(
    (el) => el.matches("button.tree-row") && el.textContent!.toLowerCase() > name.toLowerCase(),
  );
  group.element.insertBefore(treeNode({ name, path, isDir: false }, dir, group.depth), next ?? null);
}

export async function newFileInFolder(): Promise<void> {
  if (!getState().folderPath) await chooseFolder();
  const root = getState().folderPath;
  if (!root) return;
  showView("explorer"); // builds the tree if the Explorer hasn't been shown yet

  const dir = targetDir && groups.has(targetDir) ? targetDir : root;
  const group = groups.get(dir)!;
  await group.expand();
  const name = await askForName(group);
  if (!name) return;
  if (/[/\\]/.test(name)) {
    await message("A file name can't contain “/” or “\\”.", { title: "Can't Create File", kind: "error" });
    return;
  }

  const path = await join(dir, name);
  try {
    await invoke("create_file", { path });
  } catch (error) {
    await message(String(error), { title: `Can't Create “${name}”`, kind: "error" });
    return;
  }
  insertFileRow(group, dir, name, path);
  await openPath(path);
}

export const explorerView: View = {
  id: "explorer",
  label: "Explorer",
  icon: Files,
  shortcut: { key: "E", mod: true, shift: true },
  actions: [{ label: "New File", icon: FilePlus, shortcut: newFileInFolderShortcut, run: newFileInFolder }],
  render(container) {
    const empty = emptyState(`Open a folder  ${formatShortcut(openFolderShortcut)}`);
    const tree = document.createElement("div");
    tree.setAttribute("role", "tree");
    container.append(empty, tree);

    let shownFolder: string | null = null;
    let shownFile: string | null = null;
    onStateChange(({ folderPath, filePath }) => {
      if (folderPath !== shownFolder) {
        shownFolder = folderPath;
        empty.hidden = !!folderPath;
        tree.replaceChildren();
        groups.clear();
        targetDir = null;
        if (folderPath) {
          const loaded = addChildren(tree, folderPath, 0);
          groups.set(folderPath, { element: tree, depth: 0, expand: () => loaded });
        }
      }
      if (filePath !== shownFile) {
        shownFile = filePath;
        for (const row of tree.querySelectorAll<HTMLElement>(".tree-row")) {
          row.classList.toggle("is-selected", row.dataset.path === filePath);
        }
      }
    });
  },
};
