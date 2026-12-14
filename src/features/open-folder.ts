/**
 * Open a folder (⇧⌘O): native folder panel, then the Explorer shows it as a file tree.
 * Reopens the last folder on start. The tree itself lives in views/explorer.ts.
 */
import { open } from "@tauri-apps/plugin-dialog";
import { onStateChange, setState } from "../core/state";
import { registerShortcut } from "../core/shortcuts";
import { showView } from "./sidebar";

export const openFolderShortcut = { key: "O", mod: true, shift: true };
const lastFolderKey = "quill.lastFolder";

export async function chooseFolder(): Promise<void> {
  const path = await open({ directory: true, multiple: false });
  if (!path) return;
  setState({ folderPath: path });
  showView("explorer");
}

export function setupOpenFolder(): void {
  registerShortcut(openFolderShortcut, chooseFolder);
  const last = localStorage.getItem(lastFolderKey);
  if (last) setState({ folderPath: last });
  onStateChange(({ folderPath }) => {
    if (folderPath) localStorage.setItem(lastFolderKey, folderPath);
  });
}
