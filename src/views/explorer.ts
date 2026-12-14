/**
 * The Explorer: a file tree of state.folderPath. Folders load their contents the
 * first time they're expanded; clicking a file opens it in the editor.
 * New File (⌥⌘N) asks for a name inline, in the folder last clicked (or the root);
 * like VS Code, "utils/math.ts" also creates the folders on the way.
 * Delete (⌘⌫ on a focused row, or right-click > Move to Trash) moves it to the Trash.
 * File icons come from the file-type registry in core/file-types.ts.
 * To change which files are hidden, edit HIDDEN in src-tauri/src/lib.rs.
 */
import { invoke } from "@tauri-apps/api/core";
import { Menu } from "@tauri-apps/api/menu";
import { join } from "@tauri-apps/api/path";
import { message } from "@tauri-apps/plugin-dialog";
import { ChevronRight, FilePlus, Files, Folder } from "lucide";
import { fileTypeFor } from "../core/file-types";
import { getState, onStateChange } from "../core/state";
import { formatShortcut, registerShortcut, toAccelerator } from "../core/shortcuts";
import type { View } from "../core/view";
import { loadDocument } from "../features/editor";
import { openPath } from "../features/open-file";
import { chooseFolder, openFolderShortcut } from "../features/open-folder";
import { showView } from "../features/sidebar";
import { emptyState } from "../ui/empty-state";
import { icon } from "../ui/icon";

type DirEntry = { name: string; path: string; isDir: boolean };
/** A folder's list of children in the tree; expand() shows it and waits until it's loaded. */
type Group = { element: HTMLElement; depth: number; expand(): Promise<void> };

export const newFileInFolderShortcut = { key: "N", mod: true, alt: true };
export const deleteShortcut = { key: "Backspace", mod: true };

/** Every folder shown in the tree, by path. */
const groups = new Map<string, Group>();
/** Where New File puts its file: the folder last clicked, or the folder of the file last clicked. */
let targetDir: string | null = null;
/** The highlighted row: the one last clicked, or the file opened in the editor. */
let selectedPath: string | null = null;

/** `dir` also moves the New File target; leave it out to only move the highlight. */
function select(path: string | null, dir?: string): void {
  selectedPath = path;
  if (dir !== undefined) targetDir = dir;
  for (const row of document.querySelectorAll<HTMLElement>(".tree-row")) {
    row.classList.toggle("is-selected", row.dataset.path === path);
  }
}

/** True if `path` is `dir` itself or anything inside it. */
function isInside(path: string, dir: string): boolean {
  return path === dir || path.startsWith(dir + "/") || path.startsWith(dir + "\\");
}

async function moveToTrash(path: string): Promise<void> {
  const name = path.split(/[/\\]/).pop()!;
  const choice = await message("You can restore it from the Trash.", {
    title: `Are you sure you want to delete “${name}”?`,
    kind: "warning",
    buttons: { ok: "Move to Trash", cancel: "Cancel" },
  });
  if (choice !== "Move to Trash") return;
  try {
    await invoke("move_to_trash", { path });
  } catch (error) {
    await message(String(error), { title: `Can't Delete “${name}”`, kind: "error" });
    return;
  }

  document.querySelector(`[role="tree"] [data-path="${CSS.escape(path)}"]`)?.remove();
  for (const dir of groups.keys()) if (isInside(dir, path)) groups.delete(dir);
  if (targetDir && isInside(targetDir, path)) targetDir = null;
  if (selectedPath && isInside(selectedPath, path)) selectedPath = null;
  // The open file went with it: close it, unless it has unsaved changes (saving puts it back).
  const { filePath, edited } = getState();
  if (filePath && isInside(filePath, path) && !edited) loadDocument(null, "");
}

/** The native right-click menu for a row. */
async function showRowMenu(path: string): Promise<void> {
  const menu = await Menu.new({
    items: [
      { text: "New File…", accelerator: toAccelerator(newFileInFolderShortcut), action: () => void newFileInFolder() },
      { item: "Separator" },
      { text: "Move to Trash", accelerator: toAccelerator(deleteShortcut), action: () => void moveToTrash(path) },
    ],
  });
  await menu.popup();
}

async function addChildren(group: HTMLElement, dir: string, depth: number): Promise<void> {
  try {
    const entries = await invoke<DirEntry[]>("list_dir", { path: dir });
    group.append(...entries.map((entry) => treeNode(entry, dir, depth)));
  } catch (error) {
    group.append(emptyState(String(error))); // e.g. no permission to read the folder
  }
}

/** Re-reads a folder: adds new entries, drops gone ones, and keeps rows already shown
 * (and anything expanded under them) exactly as they are. */
async function refresh(group: Group, dir: string): Promise<void> {
  const entries = await invoke<DirEntry[]>("list_dir", { path: dir });
  const shown = new Map([...group.element.children].map((el) => [(el as HTMLElement).dataset.path, el]));
  group.element.replaceChildren(...entries.map((e) => shown.get(e.path) ?? treeNode(e, dir, group.depth)));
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
    row.append(spacer(), icon(fileTypeFor(entry.name).icon), nameLabel(entry.name));
    row.classList.toggle("is-selected", entry.path === selectedPath);
    row.addEventListener("click", async () => {
      select(entry.path, dir);
      await openPath(entry.path);
      row.focus(); // like VS Code: a single click keeps focus in the tree, ready for ⌘⌫
    });
    row.addEventListener("contextmenu", () => {
      select(entry.path, dir);
      showRowMenu(entry.path);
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
  row.classList.toggle("is-selected", entry.path === selectedPath);
  row.addEventListener("click", () => {
    select(entry.path, entry.path);
    row.focus(); // WebKit doesn't focus buttons on click
    setExpanded(row.getAttribute("aria-expanded") !== "true");
  });
  row.addEventListener("contextmenu", () => {
    select(entry.path, entry.path);
    showRowMenu(entry.path);
  });

  const node = document.createElement("div");
  node.dataset.path = entry.path;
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
  row.append(spacer(), icon(fileTypeFor("").icon), input);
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

/** Shows a newly created file: refreshes each folder on its way, expanding them as it goes. */
async function reveal(dir: string, segments: string[]): Promise<void> {
  let current = dir;
  for (const [i, segment] of segments.entries()) {
    await refresh(groups.get(current)!, current);
    if (i === segments.length - 1) break;
    current = await join(current, segment);
    await groups.get(current)!.expand();
  }
  targetDir = current;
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
  const segments = name.split(/[/\\]/);
  if (segments.some((part) => part === "" || part === "." || part === "..")) {
    await message(`“${name}” isn't a valid file name.`, { title: "Can't Create File", kind: "error" });
    return;
  }

  const path = await join(dir, ...segments);
  try {
    await invoke("create_file", { path });
  } catch (error) {
    await message(String(error), { title: `Can't Create “${name}”`, kind: "error" });
    return;
  }
  await reveal(dir, segments);
  await openPath(path);
  document.querySelector(`.tree-row[data-path="${CSS.escape(path)}"]`)?.scrollIntoView({ block: "nearest" });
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

    // Only while a tree row has focus: in the editor ⌘⌫ deletes to the start of the line.
    const focusedRow = () => (tree.contains(document.activeElement) ? document.activeElement : null);
    registerShortcut(
      deleteShortcut,
      () => moveToTrash((focusedRow() as HTMLElement).dataset.path!),
      () => focusedRow() instanceof HTMLButtonElement,
    );

    let shownFolder: string | null = null;
    let shownFile: string | null = null;
    onStateChange(({ folderPath, filePath }) => {
      if (folderPath !== shownFolder) {
        shownFolder = folderPath;
        empty.hidden = !!folderPath;
        tree.replaceChildren();
        groups.clear();
        targetDir = null;
        selectedPath = getState().filePath;
        if (folderPath) {
          const loaded = addChildren(tree, folderPath, 0);
          groups.set(folderPath, { element: tree, depth: 0, expand: () => loaded });
        }
      }
      if (filePath !== shownFile) {
        shownFile = filePath;
        select(filePath);
      }
    });
  },
};
