import { Search } from "lucide";
import type { View } from "../core/view";
import { emptyState } from "../ui/empty-state";

/** Search across files. For now it only shows an empty state. */
export const searchView: View = {
  id: "search",
  label: "Search",
  icon: Search,
  shortcut: { key: "F", mod: true, shift: true },
  render(container) {
    container.append(emptyState("Open a folder to search"));
  },
};
