import { Files } from "lucide";
import type { View } from "../core/view";
import { emptyState } from "../ui/empty-state";

/** The file tree. For now it only shows that no folder is open. */
export const explorerView: View = {
  id: "explorer",
  label: "Explorer",
  icon: Files,
  shortcut: { key: "E", mod: true, shift: true },
  render(container) {
    container.append(emptyState("No folder open"));
  },
};
