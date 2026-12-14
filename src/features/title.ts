/**
 * The document title, centred in the toolbar like a macOS window title: "name — Edited".
 * Also sets the real window title (seen in the Window menu and Mission Control).
 */
import { getCurrentWindow } from "@tauri-apps/api/window";
import { onStateChange } from "../core/state";
import { fileName } from "./save-file";

export function setupTitle(): void {
  const title = document.createElement("div");
  title.className = "document-title";
  const name = document.createElement("span");
  const edited = document.createElement("span");
  edited.className = "document-edited";
  edited.textContent = " — Edited";
  title.append(name, edited);
  document.querySelector(".toolbar")!.append(title);

  let windowTitle = "";
  onStateChange(({ filePath, edited: isEdited }) => {
    name.textContent = fileName(filePath);
    edited.hidden = !isEdited;
    const next = name.textContent + (isEdited ? edited.textContent : "");
    if (next !== windowTitle) getCurrentWindow().setTitle((windowTitle = next));
  });
}
