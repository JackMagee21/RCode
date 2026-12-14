import { BugPlay } from "lucide";
import type { View } from "../core/view";
import { emptyState } from "../ui/empty-state";

export const debugMenu: View = {
    id: "debugMenu",
    label: "Debug",
    icon: BugPlay,
    shortcut: { key: "D", mod: true, shift: true },
    render(container) {
        container.append(emptyState("Open a salution to debug"));
    },
}