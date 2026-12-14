import type { IconNode } from "lucide";
import type { Shortcut } from "./shortcuts";

/** A command shown as an icon button in the sidebar header while its view is showing. */
export interface ViewAction {
  label: string;
  icon: IconNode;
  shortcut?: Shortcut;
  run(): void;
}

/**
 * A panel that can be shown in the sidebar, with a button in the activity bar.
 * Make one in src/views/ and list it in src/views/index.ts.
 */
export interface View {
  /** Unique, kebab-case. */
  id: string;
  /** Shown in the tooltip and as the sidebar heading. */
  label: string;
  /** A Lucide icon, e.g. `import { Files } from "lucide"`. */
  icon: IconNode;
  /** Opens this view from the keyboard. */
  shortcut?: Shortcut;
  /** Buttons in the sidebar header, e.g. "New File". */
  actions?: ViewAction[];
  /** Fills the view's container. Called once, the first time the view is shown. */
  render(container: HTMLElement): void;
}
