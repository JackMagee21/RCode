/**
 * The sidebar: shows the active view, collapses and expands.
 * Shortcuts: each view's own shortcut opens it; ⌘B shows/hides the sidebar.
 * A view's `actions` appear as icon buttons in the sidebar header.
 */
import { getState, onStateChange, setState } from "../core/state";
import { formatShortcut, registerShortcut } from "../core/shortcuts";
import type { View, ViewAction } from "../core/view";
import { icon } from "../ui/icon";

export const toggleSidebarShortcut = { key: "B", mod: true };

export function showView(id: string): void {
  setState({ activeViewId: id, sidebarOpen: true });
}

/** VS Code behaviour: choosing the view that's already open collapses the sidebar. */
export function toggleView(id: string): void {
  const { activeViewId, sidebarOpen } = getState();
  if (sidebarOpen && activeViewId === id) {
    setState({ sidebarOpen: false });
  } else {
    showView(id);
  }
}

export function toggleSidebar(): void {
  setState({ sidebarOpen: !getState().sidebarOpen });
}

function actionButton(action: ViewAction): HTMLButtonElement {
  const button = document.createElement("button");
  button.className = "sidebar-action";
  const tooltip = action.shortcut ? `${action.label} (${formatShortcut(action.shortcut)})` : action.label;
  button.title = tooltip;
  button.setAttribute("aria-label", tooltip);
  button.append(icon(action.icon));
  button.addEventListener("click", () => action.run());
  return button;
}

export function setupSidebar(views: View[]): void {
  const app = document.querySelector<HTMLElement>(".app")!;
  const label = document.querySelector<HTMLElement>("#sidebar-label")!;
  const content = document.querySelector<HTMLElement>("#sidebar-content")!;
  const actions = document.querySelector<HTMLElement>("#sidebar-actions")!;

  // Each view gets its own container, built the first time it's shown and
  // kept afterwards, so a view keeps its state (scroll, typed text) when you switch away.
  const containers = new Map<string, HTMLElement>();

  function containerFor(view: View): HTMLElement {
    let container = containers.get(view.id);
    if (!container) {
      container = document.createElement("div");
      container.className = "sidebar-view";
      view.render(container);
      content.append(container);
      containers.set(view.id, container);
    }
    return container;
  }

  for (const view of views) {
    if (view.shortcut) registerShortcut(view.shortcut, () => showView(view.id));
    for (const action of view.actions ?? []) {
      if (action.shortcut) registerShortcut(action.shortcut, () => action.run());
    }
  }
  registerShortcut(toggleSidebarShortcut, toggleSidebar);

  let shownViewId = "";
  onStateChange(({ activeViewId, sidebarOpen }) => {
    app.classList.toggle("sidebar-collapsed", !sidebarOpen);

    const view = views.find((v) => v.id === activeViewId);
    if (!view) return;
    label.textContent = view.label;
    // Rebuilt only when the view changes, so a focused button keeps its focus.
    if (view.id !== shownViewId) {
      shownViewId = view.id;
      actions.replaceChildren(...(view.actions ?? []).map(actionButton));
    }
    const active = containerFor(view);
    for (const container of containers.values()) container.hidden = container !== active;
  });
}
