/**
 * The sidebar: shows the active view, collapses and expands.
 * Shortcuts: each view's own shortcut opens it; ⌘B shows/hides the sidebar.
 */
import { getState, onStateChange, setState } from "../core/state";
import { registerShortcut } from "../core/shortcuts";
import type { View } from "../core/view";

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

export function setupSidebar(views: View[]): void {
  const app = document.querySelector<HTMLElement>(".app")!;
  const label = document.querySelector<HTMLElement>("#sidebar-label")!;
  const content = document.querySelector<HTMLElement>("#sidebar-content")!;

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
  }
  registerShortcut(toggleSidebarShortcut, toggleSidebar);

  onStateChange(({ activeViewId, sidebarOpen }) => {
    app.classList.toggle("sidebar-collapsed", !sidebarOpen);

    const view = views.find((v) => v.id === activeViewId);
    if (!view) return;
    label.textContent = view.label;
    const active = containerFor(view);
    for (const container of containers.values()) container.hidden = container !== active;
  });
}
