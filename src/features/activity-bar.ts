/**
 * The VS Code-style activity bar: a column of icon buttons on the left,
 * one per sidebar view. Up/Down arrow keys move between buttons.
 */
import { onStateChange } from "../core/state";
import { formatShortcut } from "../core/shortcuts";
import type { View } from "../core/view";
import { icon } from "../ui/icon";
import { toggleView } from "./sidebar";

export function setupActivityBar(views: View[]): void {
  const bar = document.querySelector<HTMLElement>("#activitybar")!;
  const buttons = new Map<string, HTMLButtonElement>();

  for (const view of views) {
    const button = createButton(view);
    buttons.set(view.id, button);
    bar.append(button);
  }

  bar.addEventListener("keydown", (e) => moveFocus(e, [...buttons.values()]));

  onStateChange(({ activeViewId, sidebarOpen }) => {
    for (const [id, button] of buttons) {
      const active = sidebarOpen && id === activeViewId;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    }
  });
}

function createButton(view: View): HTMLButtonElement {
  const button = document.createElement("button");
  button.className = "activitybar-button";
  const tooltip = view.shortcut ? `${view.label} (${formatShortcut(view.shortcut)})` : view.label;
  button.title = tooltip;
  button.setAttribute("aria-label", tooltip);
  button.append(icon(view.icon));
  button.addEventListener("click", () => toggleView(view.id));
  return button;
}

function moveFocus(e: KeyboardEvent, buttons: HTMLButtonElement[]): void {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
  if (current === -1) return;
  e.preventDefault();
  const step = e.key === "ArrowDown" ? 1 : -1;
  buttons[(current + step + buttons.length) % buttons.length].focus();
}
