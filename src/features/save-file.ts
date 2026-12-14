/**
 * Saving: ⌘S save, ⇧⌘S save as, and the native "Save changes?" alert that guards
 * unsaved work when the window closes or another file replaces it.
 * Before anything replaces the document, call `await confirmUnsaved()` and stop if it's false.
 */
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { message, save as showSavePanel } from "@tauri-apps/plugin-dialog";
import { getState } from "../core/state";
import { registerShortcut } from "../core/shortcuts";
import { getText, markSaved } from "./editor";

export const saveShortcut = { key: "S", mod: true };
export const saveAsShortcut = { key: "S", mod: true, shift: true };

export function fileName(path: string | null): string {
  return path ? path.split(/[/\\]/).pop()! : "Untitled";
}

async function writeTo(path: string): Promise<boolean> {
  const text = getText();
  try {
    await invoke("write_file", { path, contents: text });
  } catch (error) {
    await message(`The file couldn't be saved.\n\n${error}`, { title: "Can't Save File", kind: "error" });
    return false;
  }
  markSaved(path, text);
  return true;
}

/** Returns false if the user cancelled the Save panel or the save failed. */
export async function saveAs(): Promise<boolean> {
  const { filePath } = getState();
  const path = await showSavePanel({ defaultPath: filePath ?? undefined });
  return path ? writeTo(path) : false;
}

export async function save(): Promise<boolean> {
  const { filePath } = getState();
  return filePath ? writeTo(filePath) : saveAs();
}

/** true = safe to replace the document (saved, or the user chose Don't Save). */
export async function confirmUnsaved(): Promise<boolean> {
  if (!getState().edited) return true;
  const choice = await message("Your changes will be lost if you don't save them.", {
    title: `Do you want to save the changes you made to “${fileName(getState().filePath)}”?`,
    kind: "warning",
    buttons: { yes: "Save", no: "Don't Save", cancel: "Cancel" },
  });
  if (choice === "Save") return save();
  return choice === "Don't Save";
}

export function setupSaveFile(): void {
  registerShortcut(saveShortcut, save);
  registerShortcut(saveAsShortcut, saveAs);
  getCurrentWindow().onCloseRequested(async (event) => {
    if (!(await confirmUnsaved())) event.preventDefault();
  });
}
