/**
 * Open a file (⌘O): native Open panel, then the file loads into the editor. ⌘N starts a new one.
 * Reopens the last file on start, so it survives the reload `tauri dev` does when you save.
 * To open files another way (Explorer click, drag and drop), call openPath().
 */
import { invoke } from "@tauri-apps/api/core";
import { message, open } from "@tauri-apps/plugin-dialog";
import { onStateChange } from "../core/state";
import { registerShortcut } from "../core/shortcuts";
import { loadDocument } from "./editor";
import { confirmUnsaved } from "./save-file";

export const openFileShortcut = { key: "O", mod: true };
export const newFileShortcut = { key: "N", mod: true };
const lastFileKey = "quill.lastFile";

async function readFile(path: string): Promise<string> {
  return invoke<string>("read_file", { path });
}

/** Asks to save unsaved changes first; does nothing if the user cancels. */
export async function openPath(path: string): Promise<void> {
  if (!(await confirmUnsaved())) return;
  try {
    loadDocument(path, await readFile(path));
  } catch (error) {
    await message(`The file couldn't be opened.\n\n${error}`, { title: "Can't Open File", kind: "error" });
  }
}

export async function newFile(): Promise<void> {
  if (await confirmUnsaved()) loadDocument(null, "");
}

export async function chooseFile(): Promise<void> {
  const path = await open({ multiple: false, directory: false });
  if (path) await openPath(path);
}

function reopenLastFile(): void {
  const path = localStorage.getItem(lastFileKey);
  if (!path) return;
  // Quietly: a file that's since been moved or deleted just isn't reopened.
  readFile(path).then((text) => loadDocument(path, text), () => localStorage.removeItem(lastFileKey));
}

export function setupOpenFile(): void {
  registerShortcut(openFileShortcut, chooseFile);
  registerShortcut(newFileShortcut, newFile);
  reopenLastFile();
  onStateChange(({ filePath }) => {
    if (filePath) localStorage.setItem(lastFileKey, filePath);
  });
}
