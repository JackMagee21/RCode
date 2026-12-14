/** The quiet one-line message shown when a panel has nothing in it. */
export function emptyState(text: string): HTMLElement {
  const p = document.createElement("p");
  p.className = "empty-state";
  p.textContent = text;
  return p;
}
