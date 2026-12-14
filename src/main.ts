/**
 * Entry point: switches on every feature. It holds no logic of its own.
 *
 * Code layout (one feature per file):
 *   core/      shared building blocks: app state, keyboard shortcuts, the View type
 *   ui/        small helpers that build pieces of the page (icons, empty states)
 *   features/  one file per feature, each exporting a setupX() function
 *   views/     one file per sidebar view (Explorer, Search, ...)
 *
 * To add a sidebar view: add a file to views/ and list it in views/index.ts.
 * To add a feature:      add a file to features/ and call its setup function below.
 */
import { setState } from "./core/state";
import { setupActivityBar } from "./features/activity-bar";
import { setupEditor } from "./features/editor";
import { setupMenuBar } from "./features/menu-bar";
import { setupNoContextMenu } from "./features/no-context-menu";
import { setupOpenFile } from "./features/open-file";
import { setupOpenFolder } from "./features/open-folder";
import { setupSaveFile } from "./features/save-file";
import { setupSidebar } from "./features/sidebar";
import { setupTitle } from "./features/title";
import { setupWindowFocus } from "./features/window-focus";
import { views } from "./views";

setState({ activeViewId: views[0].id, sidebarOpen: true });

setupWindowFocus();
setupNoContextMenu();
setupSidebar(views);
setupActivityBar(views);
setupEditor();
setupOpenFile();
setupOpenFolder();
setupSaveFile();
setupTitle();
setupMenuBar(views);
