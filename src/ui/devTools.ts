import { useSyncExternalStore } from 'react';

// The writer's view and the developer's. Pen to Ink is first a writing tool: by default it shows what a writer needs
// (their script, the story, playing it, sharing it) and leaves out what only matters to whoever puts the story in a game
// (the Ink, ids, Unity and Unreal packages, simulated game state, test runs). Menu → "Tools for game developers" turns
// those on, here and in every later visit in this browser.
//
// While they're off, the page's root element has the class "writer", so a stylesheet can leave a technical detail out
// without each component asking (see pen-to-ink.css); components that need to know call useDevTools().

const KEY = 'narrative-bridge.dev-tools';
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

let on = read();

function apply() {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('writer', !on);
}
apply();

/** Turns the tools for game developers on or off (remembered in this browser). */
export function setDevTools(next: boolean) {
  on = next;
  try {
    localStorage.setItem(KEY, next ? 'on' : 'off');
  } catch {
    /* this visit only */
  }
  apply();
  for (const l of listeners) l();
}

/** Whether the tools for game developers are shown. */
export function useDevTools(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => on,
    () => false,
  );
}
