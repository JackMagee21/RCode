/**
 * Turns off the browser's right-click menu, which would make the app feel like a web page.
 * The editor can re-enable it later by stopping the event from reaching document.
 */
export function setupNoContextMenu(): void {
  document.addEventListener("contextmenu", (e) => e.preventDefault());
}
