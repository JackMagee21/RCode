# Design guide: make it feel native to macOS

Every UI change in this project must look and behave like a well-made native
macOS app, in the spirit of Apple's Human Interface Guidelines (HIG). When in
doubt, ask: "Would this look out of place next to Finder, Notes or Xcode?"
If yes, change it.

The goal is Apple's *feel*, not Apple's *brand*: never use Apple logos,
product names, or copied artwork, and never bundle Apple font files.

---

## Code structure: one feature, one file

The TypeScript in `src/` is modular so it is easy to edit and build on.
Every feature lives in its own file; `src/main.ts` only switches them on.

```
src/main.ts      entry point: calls each feature's setup function, no logic
src/core/        shared building blocks: state.ts (app state), shortcuts.ts, view.ts
src/ui/          small helpers that build pieces of the page (icon, empty state)
src/features/    one file per feature, each exporting setupX()
src/views/       one file per sidebar view, listed in views/index.ts
```

- **New sidebar view:** add a file to `src/views/` and list it in `src/views/index.ts`.
- **New feature:** add a file to `src/features/` exporting `setupX()`, call it in `main.ts`.
- Features talk through `core/state.ts` (setState / onStateChange) rather than
  reaching into each other's DOM.
- Shortcuts go through `registerShortcut()` in `core/shortcuts.ts`, never a new keydown listener.
- Start every file with a short comment saying what it does and how to extend it.

---

## 1. Principles

1. **Content first.** The document or editor is the hero. Toolbars, sidebars
   and status bars are quiet, low-contrast and small.
2. **Clarity over decoration.** No ornament that doesn't help the user.
   Remove a border, shadow or colour before adding one.
3. **Consistency with the platform.** Use the controls, shortcuts and layouts
   Mac users already know. Don't invent new patterns for solved problems.
4. **Restraint with colour.** Neutral greys plus ONE accent colour. Colour
   means "interactive", "selected" or "important", never decoration.
5. **Depth through materials.** Translucent, blurred sidebars and soft
   shadows on floating things, not thick borders or heavy drop shadows.
6. **Calm motion.** Short, smooth, purposeful. Nothing bounces or flashes.
7. **Precision.** Everything aligns to the grid. Pixel-level details matter:
   consistent radii, consistent spacing, crisp 1px separators.

---

## 2. Design tokens

All styling uses these CSS variables. **Never hard-code a colour, size,
radius or duration** in a component; add a token here first if one is missing.
Values approximate macOS system colours.

```css
:root {
  color-scheme: light dark;

  /* Typography */
  --font-ui: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif;
  --font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif;
  --font-mono: "SF Mono", ui-monospace, Menlo, Monaco, monospace;

  --text-large-title: 26px;
  --text-title-1: 22px;
  --text-title-2: 17px;
  --text-title-3: 15px;
  --text-headline: 13px;   /* weight 600 */
  --text-body: 13px;       /* the default for all app UI */
  --text-callout: 12px;
  --text-subheadline: 11px;
  --text-footnote: 10px;
  --text-code: 12px;

  /* Spacing: 4px base grid */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;   /* standard window content margin */
  --space-6: 24px;
  --space-8: 32px;

  /* Radii */
  --radius-xs: 4px;   /* small chips, checkboxes */
  --radius-sm: 6px;   /* buttons, text fields, list selection */
  --radius-md: 10px;  /* cards, popovers, panels */
  --radius-lg: 12px;  /* sheets, dialogs */

  /* Sizes */
  --control-height: 24px;       /* regular push button / text field */
  --control-height-large: 28px;
  --row-height: 26px;           /* sidebar and list rows */
  --toolbar-height: 52px;       /* unified title bar + toolbar */
  --statusbar-height: 22px;
  --sidebar-width: 240px;
  --activitybar-width: 48px;    /* VS Code-style view switcher strip */
  --activitybar-button: 32px;
  --traffic-lights-width: 78px; /* space kept clear for the window buttons */

  /* Motion */
  --ease-out: cubic-bezier(0.25, 0.1, 0.25, 1);
  --duration-fast: 120ms;   /* hover, press */
  --duration-base: 200ms;   /* show/hide, expand */
  --duration-slow: 300ms;   /* sheets, larger panels */

  /* Light appearance */
  --accent: #007aff;
  --accent-text: #ffffff;
  --focus-ring: rgba(0, 122, 255, 0.5);

  --bg-window: #ececec;
  --bg-content: #ffffff;                 /* editor, documents */
  --bg-sidebar: rgba(236, 236, 236, 0.72);
  --bg-control: #ffffff;
  --bg-hover: rgba(0, 0, 0, 0.05);
  --bg-pressed: rgba(0, 0, 0, 0.1);
  --bg-selected: rgba(0, 122, 255, 0.15);         /* window focused */
  --bg-selected-inactive: rgba(0, 0, 0, 0.08);    /* window not focused */

  --text-primary: rgba(0, 0, 0, 0.85);
  --text-secondary: rgba(0, 0, 0, 0.5);
  --text-tertiary: rgba(0, 0, 0, 0.26);
  --separator: rgba(0, 0, 0, 0.1);

  --red: #ff3b30;
  --orange: #ff9500;
  --yellow: #ffcc00;
  --green: #28cd41;

  --shadow-popover: 0 0 0 0.5px rgba(0, 0, 0, 0.12), 0 8px 28px rgba(0, 0, 0, 0.18);
  --shadow-control: 0 0 0 0.5px rgba(0, 0, 0, 0.15), 0 1px 1px rgba(0, 0, 0, 0.06);
}

@media (prefers-color-scheme: dark) {
  :root {
    --accent: #0a84ff;
    --focus-ring: rgba(10, 132, 255, 0.55);

    --bg-window: #2b2b2b;
    --bg-content: #1e1e1e;
    --bg-sidebar: rgba(40, 40, 40, 0.7);
    --bg-control: rgba(255, 255, 255, 0.1);
    --bg-hover: rgba(255, 255, 255, 0.06);
    --bg-pressed: rgba(255, 255, 255, 0.12);
    --bg-selected: rgba(10, 132, 255, 0.3);
    --bg-selected-inactive: rgba(255, 255, 255, 0.1);

    --text-primary: rgba(255, 255, 255, 0.85);
    --text-secondary: rgba(255, 255, 255, 0.55);
    --text-tertiary: rgba(255, 255, 255, 0.25);
    --separator: rgba(255, 255, 255, 0.1);

    --red: #ff453a;
    --orange: #ff9f0a;
    --yellow: #ffd60a;
    --green: #32d74b;

    --shadow-popover: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 8px 28px rgba(0, 0, 0, 0.5);
    --shadow-control: 0 0 0 0.5px rgba(255, 255, 255, 0.1);
  }
}
```

---

## 3. Typography

- App UI uses `--font-ui` at `--text-body` (13px). This is the Mac app
  scale: don't scale up to typical website sizes (16px+) inside the app.
- Hierarchy comes from **weight and colour**, not size jumps: headlines are
  600 weight; secondary info uses `--text-secondary`.
- Never use weights above 700 in app UI. Avoid all-caps except tiny section
  labels in sidebars (11px, 600 weight, `--text-secondary`, letter-spacing 0.02em).
- Text that isn't meant to be copied (labels, buttons, tabs, sidebar rows)
  gets `user-select: none`. Only content (the editor, documents) is selectable.
- Use `-webkit-font-smoothing: antialiased` on the root.
- Numbers that change (line/column, counts) use
  `font-variant-numeric: tabular-nums` so they don't jitter.

---

## 4. Layout and window structure

Follow the standard macOS document-app layout:

```
┌───────────────────────────────────────────────────────┐
│ ● ● ●   (toolbar / tabs in the unified title bar)     │  --toolbar-height
├──────────────┬────────────────────────────────────────┤
│ Sidebar      │ Content (editor)                       │
│ translucent  │ --bg-content                           │
│              │                                        │
├──────────────┴────────────────────────────────────────┤
│ Status bar (small, --text-secondary)                  │  --statusbar-height
└───────────────────────────────────────────────────────┘
```

- **Title bar:** use an overlay title bar (Tauri: `"titleBarStyle": "Overlay"`,
  `"hiddenTitle": true`). Leave ~78px clear on the left for the traffic-light
  buttons. The top strip must be draggable: `data-tauri-drag-region` on the
  toolbar background, but NOT on buttons inside it.
- **Sidebar:** left side, `--sidebar-width`, translucent (`--bg-sidebar` with
  `backdrop-filter: blur(20px) saturate(180%)`), extends to the very top of
  the window behind the traffic lights. Separated from content by a 1px
  `--separator` line, nothing heavier. Resizable by dragging its edge.
- **Content:** fills the rest. No margins around the editor itself.
- **Separators:** 1px `--separator`. Never use borders thicker than 1px.
- **Empty states:** centred, `--text-secondary`, one short line plus the
  keyboard shortcut to fix it (e.g. "Open a folder  ⇧⌘O").
- Respect `--space-*` everywhere. Padding inside panels is `--space-5` (20px);
  between related items `--space-2`; between groups `--space-4`.

---

## 5. Components

### Buttons
- Height `--control-height`, radius `--radius-sm`, `--text-body`, padding
  `0 var(--space-3)`.
- **Default (primary) button:** `--accent` background, white text. At most
  ONE per view or dialog.
- **Regular button:** `--bg-control` with `--shadow-control`.
- **Toolbar buttons:** borderless, icon only, 28×28px, `--radius-sm`; show
  `--bg-hover` on hover. Always give them a tooltip (`title`) that includes
  the shortcut.
- Pressed state: `--bg-pressed`. Disabled: 40% opacity, no hover.
- No gradients, no text shadows, no uppercase labels on buttons.

### Text fields
- Height `--control-height`, radius `--radius-sm`, `--bg-control`, 1px
  `--separator` border.
- Focus: `box-shadow: 0 0 0 3px var(--focus-ring)` (the macOS focus ring),
  never just a colour change.

### Sidebar / lists / file tree
- Rows are `--row-height`, `--text-body`, `--radius-sm`, inset `var(--space-2)`
  from the sidebar edges (selection highlight doesn't touch the edges).
- Selected row: `--bg-selected` while the window is focused, and
  `--bg-selected-inactive` when it isn't (listen to window focus/blur).
- Disclosure triangles (▸ / ▾) are `--text-secondary`, rotate with
  `--duration-base`.
- Icons are 16px and line up in a column.

### Tabs (document tabs)
- Live in the title-bar area, like Safari/Finder tabs: equal width, centred
  title, close button appears on hover only (on the left side, as on macOS).
- Unsaved document: show a small dot in place of the close button.
- Active tab blends into the content (`--bg-content`); inactive tabs are
  slightly darker and use `--text-secondary`.

### Popovers, menus and dialogs
- Popovers/menus: `--radius-md`, `--shadow-popover`, translucent background
  with blur.
- Confirmations ("Save changes?") use **native dialogs** (Tauri dialog
  plugin), never custom HTML modals. Button wording follows the HIG:
  "Save", "Don't Save", "Cancel", not "Yes/No/OK".
- Prefer the **native menu bar** for commands (Tauri menu in Rust) over
  custom in-window menus. Every command that's in a toolbar is also in the
  menu bar with its shortcut.

### Status bar
- `--statusbar-height`, `--text-subheadline`, `--text-secondary`,
  tabular numbers. Items separated by `--space-4`, no dividers.

### Code editor (CodeMirror)
- Font `--font-mono` at `--text-code`, line-height 1.5.
- Theme follows the system appearance: an Xcode-like light theme in light
  mode and dark theme in dark mode (`@uiw/codemirror-theme-xcode`), switched
  live on `prefers-color-scheme` change.
- Gutter is subtle: `--text-tertiary` numbers, no gutter border.
- Selection uses the accent colour at low opacity; cursor uses `--accent`.

---

## 6. Icons

- Use one thin, consistent line-icon set (e.g. **Lucide**) at 16px with a
  1.5px stroke, coloured `currentColor` so they follow text colour.
- Do NOT use SF Symbols artwork or Apple's icons; their licences don't allow it here.
- The app icon follows the macOS icon shape (rounded square, subtle
  gradient, soft shadow) but is our own design.

---

## 7. Motion and interaction

- Hover/press: `--duration-fast`. Expand/collapse, show/hide: `--duration-base`.
  Sheets and large panels: `--duration-slow`. Always `--ease-out`.
- Animate only `opacity` and `transform` (cheap and smooth).
- Respect `@media (prefers-reduced-motion: reduce)`: turn off all
  non-essential animation.
- Cursor: macOS apps use the **arrow** cursor for buttons and rows, not the
  pointing hand. Only real links get `cursor: pointer`.
- No custom scrollbars: let the system draw them (they overlay and auto-hide).
- Disable the browser feel: no text selection on UI chrome, no image
  dragging (`-webkit-user-drag: none`), no default context menu on UI
  chrome (show a native-style one or none).

---

## 8. Keyboard (Mac conventions)

- Every action has a standard shortcut where one exists: ⌘N new, ⌘O open,
  ⌘S save, ⇧⌘S save as, ⌘W close tab, ⌘F find, ⌘, settings,
  ⌃Tab / ⌃⇧Tab next/previous tab, ⌘Q quit.
- Show shortcuts with Mac symbols (⌘ ⇧ ⌥ ⌃) in tooltips and empty states.
  On Windows/Linux, show Ctrl+… instead.
- Everything is reachable by keyboard; focus rings are always visible on
  keyboard focus (`:focus-visible`).

---

## 9. Accessibility

- Text contrast meets WCAG AA in BOTH light and dark mode.
- Icon-only buttons have an `aria-label`.
- Don't convey state by colour alone (e.g. unsaved = dot + "Edited" in title).
- Respect `prefers-reduced-motion` and `prefers-contrast: more`
  (strengthen `--separator` and secondary text when set).

---

## 10. Apple-style web pages (README site, landing page)

When building a marketing or project page rather than app UI:

- Big, confident headlines in `--font-display`, 48–80px, weight 600,
  slightly tight letter-spacing (`-0.015em`), centred.
- One idea per full-width section, with huge whitespace (120px+ vertical padding).
- Short copy: a headline, one sentence, one call to action.
- Large product screenshots of the app, on plain white, light grey
  (`#f5f5f7`) or black backgrounds.
- Body text 17–21px, `--text-secondary` for supporting lines.
- Subtle scroll-in fades only; no parallax overload, no carousels.

---

## 11. Don'ts

- ❌ More than one accent colour, or colour used as decoration
- ❌ Borders thicker than 1px, heavy drop shadows, gradients on controls
- ❌ Web-style 16px+ UI text, big padded "cards" everywhere, pill-shaped everything
- ❌ Custom HTML modals for save/confirm (use native dialogs)
- ❌ Pointer (hand) cursor on buttons
- ❌ Custom scrollbars
- ❌ Hard-coded colours or sizes instead of tokens
- ❌ A UI that only works in light mode
- ❌ Apple logos, product names, SF Symbols or bundled SF font files

---

## 12. Before you finish any UI change

1. Run the app (`npm run tauri dev`) and **look at it** in both light and
   dark mode. Take a screenshot if you can.
2. Check it against this file, section by section.
3. Check alignment: does everything sit on the 4px grid? Do radii match?
4. Check it with the window unfocused (selection colours change).
5. Check keyboard: can you reach and trigger it without a mouse?
6. Ask the one question: would this look at home next to Finder and Notes?
