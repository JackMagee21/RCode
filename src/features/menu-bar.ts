/**
 * The native menu bar: quill, File, Edit, View, Window.
 * Each item calls the same function as its keyboard shortcut; the shortcuts themselves
 * are registered by their own features (the page handles the key first, so nothing runs twice).
 * To add a command: export its function and Shortcut from its feature, then add an item here.
 */
import { Menu, MenuItem } from "@tauri-apps/api/menu";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { onStateChange } from "../core/state";
import { registerShortcut, toAccelerator, type Shortcut } from "../core/shortcuts";
import type { View } from "../core/view";
import { chooseFile, newFile, newFileShortcut, openFileShortcut } from "./open-file";
import { chooseFolder, openFolderShortcut } from "./open-folder";
import { save, saveAs, saveAsShortcut, saveShortcut } from "./save-file";
import { showView, toggleSidebar, toggleSidebarShortcut } from "./sidebar";
import { newFileInFolder, newFileInFolderShortcut } from "../views/explorer";

const quitShortcut = { key: "Q", mod: true };

/** Closing the window runs the unsaved-changes check, then the app quits with its last window. */
function quit(): void {
  getCurrentWindow().close();
}

function item(text: string, action: () => unknown, shortcut?: Shortcut) {
  return { text, action: () => void action(), accelerator: shortcut && toAccelerator(shortcut) };
}

const separator = { item: "Separator" } as const;

export async function setupMenuBar(views: View[]): Promise<void> {
  registerShortcut(quitShortcut, quit);

  const sidebarItem = await MenuItem.new(item("Hide Sidebar", toggleSidebar, toggleSidebarShortcut));
  onStateChange(({ sidebarOpen }) => {
    sidebarItem.setText(sidebarOpen ? "Hide Sidebar" : "Show Sidebar");
  });

  const menu = await Menu.new({
    items: [
      {
        text: "quill",
        items: [
          { item: { About: null } },
          separator,
          { item: "Services" },
          separator,
          { item: "Hide" },
          { item: "HideOthers" },
          { item: "ShowAll" },
          separator,
          item("Quit quill", quit, quitShortcut),
        ],
      },
      {
        text: "File",
        items: [
          item("New File", newFile, newFileShortcut),
          item("New File in Folder…", newFileInFolder, newFileInFolderShortcut),
          separator,
          item("Open…", chooseFile, openFileShortcut),
          item("Open Folder…", chooseFolder, openFolderShortcut),
          separator,
          item("Save", save, saveShortcut),
          item("Save As…", saveAs, saveAsShortcut),
          separator,
          { item: "CloseWindow" },
        ],
      },
      {
        text: "Edit",
        items: [
          { item: "Undo" },
          { item: "Redo" },
          separator,
          { item: "Cut" },
          { item: "Copy" },
          { item: "Paste" },
          { item: "SelectAll" },
        ],
      },
      {
        text: "View",
        items: [
          ...views.map((view) => item(view.label, () => showView(view.id), view.shortcut)),
          separator,
          sidebarItem,
          separator,
          { item: "Fullscreen" },
        ],
      },
      {
        text: "Window",
        items: [{ item: "Minimize" }, { item: "Zoom" }, separator, { item: "BringAllToFront" }],
      },
    ],
  });
  await menu.setAsAppMenu();
}
