/**
 * The Explorer: a file tree of state.folderPath. Folders load their contents the
 * first time they're expanded; clicking a file opens it in the editor.
 * To change which files are hidden, edit HIDDEN in src-tauri/src/lib.rs.
 */
import { invoke } from "@tauri-apps/api/core";
import { ChevronRight, File, Files, Folder } from "lucide";
import { getState, onStateChange } from "../core/state";
import { formatShortcut } from "../core/shortcuts";
import type { View } from "../core/view";
import { openPath } from "../features/open-file";
import { openFolderShortcut } from "../features/open-folder";
import { emptyState } from "../ui/empty-state";
import { icon } from "../ui/icon";

type DirEntry = { name: string; path: string; isDir: boolean };

async function addChildren(group: HTMLElement, dir: string, depth: number): Promise<void> {
  try {
    const entries = await invoke<DirEntry[]>("list_dir", { path: dir });
    group.append(...entries.map((entry) => treeNode(entry, depth)));
  } catch (error) {
    group.append(emptyState(String(error))); // e.g. no permission to read the folder
  }
}

function treeNode(entry: DirEntry, depth: number): HTMLElement {
  const row = document.createElement("button");
  row.className = "tree-row";
  row.dataset.path = entry.path;
  row.setAttribute("role", "treeitem");
  row.style.setProperty("--depth", String(depth));

  const name = document.createElement("span");
  name.className = "tree-name";
  name.textContent = entry.name;

  if (!entry.isDir) {
    const spacer = document.createElement("span");
    spacer.className = "tree-spacer";
    row.append(spacer, icon(File), name);
    row.classList.toggle("is-selected", entry.path === getState().filePath);
    row.addEventListener("click", () => openPath(entry.path));
    return row;
  }

  const chevron = icon(ChevronRight);
  chevron.classList.add("tree-chevron");
  row.append(chevron, icon(Folder), name);
  row.setAttribute("aria-expanded", "false");

  const children = document.createElement("div");
  children.setAttribute("role", "group");
  children.hidden = true;
  let loaded = false;
  row.addEventListener("click", () => {
    const expand = children.hidden;
    children.hidden = !expand;
    row.setAttribute("aria-expanded", String(expand));
    if (expand && !loaded) {
      loaded = true;
      addChildren(children, entry.path, depth + 1);
    }
  });

  const node = document.createElement("div");
  node.append(row, children);
  return node;
}

export const explorerView: View = {
  id: "explorer",
  label: "Explorer",
  icon: Files,
  shortcut: { key: "E", mod: true, shift: true },
  render(container) {
    const empty = emptyState(`Open a folder\u00a0\u00a0${formatShortcut(openFolderShortcut)}`);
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
        if (folderPath) addChildren(tree, folderPath, 0);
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
