/**
 * Keyboard shortcuts. Register one with registerShortcut(); every
 * shortcut in the app goes through here, so there is one keydown listener.
 */

/** `mod` is ⌘ on Mac and Ctrl on Windows/Linux. `key` is a single uppercase letter or a key name. */
export type Shortcut = {
  key: string;
  mod?: boolean;
  shift?: boolean;
  alt?: boolean;
  ctrl?: boolean;
};

export const isMac = navigator.platform.toUpperCase().includes("MAC");

const bindings: { shortcut: Shortcut; run: () => void; when?: () => boolean }[] = [];
let listening = false;

/** `when`: only handle the key while this returns true, e.g. while a panel has focus.
 * Otherwise the key goes on to the editor (or the next matching shortcut). */
export function registerShortcut(shortcut: Shortcut, run: () => void, when?: () => boolean): void {
  bindings.push({ shortcut, run, when });
  if (!listening) {
    window.addEventListener("keydown", onKeyDown);
    listening = true;
  }
}

/** For tooltips: "⇧⌘E" on Mac, "Ctrl+Shift+E" elsewhere. */
export function formatShortcut(s: Shortcut): string {
  if (isMac) {
    return `${s.ctrl ? "⌃" : ""}${s.alt ? "⌥" : ""}${s.shift ? "⇧" : ""}${s.mod ? "⌘" : ""}${s.key}`;
  }
  const parts: string[] = [];
  if (s.ctrl || s.mod) parts.push("Ctrl");
  if (s.alt) parts.push("Alt");
  if (s.shift) parts.push("Shift");
  parts.push(s.key);
  return parts.join("+");
}

/** For the native menu: Tauri accelerator syntax, e.g. "CmdOrCtrl+Shift+E". */
export function toAccelerator(s: Shortcut): string {
  return [s.ctrl && "Ctrl", s.mod && "CmdOrCtrl", s.alt && "Alt", s.shift && "Shift", s.key]
    .filter(Boolean)
    .join("+");
}

function matches(e: KeyboardEvent, s: Shortcut): boolean {
  const wantMeta = isMac && !!s.mod;
  const wantCtrl = isMac ? !!s.ctrl : !!(s.ctrl || s.mod);
  // On a Mac, ⌥ turns e.key into a special character (⌥N is "˜"), so match the physical key instead.
  const keyMatches =
    s.alt && /^[A-Z]$/i.test(s.key)
      ? e.code === `Key${s.key.toUpperCase()}`
      : e.key.toUpperCase() === s.key.toUpperCase();
  return (
    keyMatches &&
    e.metaKey === wantMeta &&
    e.ctrlKey === wantCtrl &&
    e.shiftKey === !!s.shift &&
    e.altKey === !!s.alt
  );
}

function onKeyDown(e: KeyboardEvent): void {
  const binding = bindings.find((b) => matches(e, b.shortcut) && (!b.when || b.when()));
  if (binding) {
    e.preventDefault();
    binding.run();
  }
}
