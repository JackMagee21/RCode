/**
 * Every sidebar view, in activity bar order (top to bottom).
 * To add one: create a file in this folder like explorer.ts, then add it here.
 */
import type { View } from "../core/view";
import { explorerView } from "./explorer";
import { searchView } from "./search";
import { sourceControlView } from "./source-control";
import { debugMenu } from "./debug";

export const views: View[] = [explorerView, searchView, sourceControlView, debugMenu];
