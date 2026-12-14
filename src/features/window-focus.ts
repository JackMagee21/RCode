/**
 * Adds `window-inactive` to <body> while the window is in the background,
 * so selection colours can dim like they do in native Mac apps.
 */
export function setupWindowFocus(): void {
  window.addEventListener("focus", () => document.body.classList.remove("window-inactive"));
  window.addEventListener("blur", () => document.body.classList.add("window-inactive"));
}
