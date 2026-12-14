import { createElement, type IconNode } from "lucide";

/** A Lucide icon at the app's standard size and stroke (CLAUDE.md section 6). */
export function icon(node: IconNode, size = 16): SVGElement {
  const svg = createElement(node);
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("stroke-width", "1.5");
  svg.setAttribute("aria-hidden", "true");
  return svg;
}
