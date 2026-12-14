/**
 * App-wide UI state, in one place.
 * Change it with setState(); react to changes with onStateChange().
 * To track something new (e.g. the open file), add a field to State.
 */
export type State = {
  /** Which sidebar view is showing (a View id). */
  activeViewId: string;
  sidebarOpen: boolean;
};

type Listener = (state: Readonly<State>) => void;

let state: State = { activeViewId: "", sidebarOpen: true };
const listeners = new Set<Listener>();

export function getState(): Readonly<State> {
  return state;
}

export function setState(changes: Partial<State>): void {
  state = { ...state, ...changes };
  for (const listener of listeners) listener(state);
}

/** Calls the listener now and after every change. Returns a function that stops listening. */
export function onStateChange(listener: Listener): () => void {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}
