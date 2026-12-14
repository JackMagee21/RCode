import { GitBranch } from "lucide";
import type { View } from "../core/view";
import { emptyState } from "../ui/empty-state";

/** Git changes. For now it only shows an empty state. */
export const sourceControlView: View = {
  id: "source-control",
  label: "Source Control",
  icon: GitBranch,
  shortcut: { key: "G", ctrl: true, shift: true },
  render(container) {
    container.append(emptyState("Open a folder to see changes"));
  },
};
