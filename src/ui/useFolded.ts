import { useEffect, useState } from 'react';

// Which groups (conversations, acts or scenes; see foldGroups in core/scenes.ts) are folded, per story: shared by
// Review's contents and the story map, and kept in this browser. (The key is the story map's from before Review
// folded too, so folds made there carry over.)

const keyOf = (projectId: string) => `narrative-bridge.map-folded.${projectId}`;

function read(projectId: string): Set<string> {
  try {
    const raw = localStorage.getItem(keyOf(projectId));
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

/** The folded groups' ids, and a way to change them (saved at once, and seen by the other page when it opens). */
export function useFolded(projectId: string): [Set<string>, (next: Set<string>) => void] {
  const [folded, setFoldedState] = useState<Set<string>>(() => read(projectId));
  useEffect(() => setFoldedState(read(projectId)), [projectId]);
  const setFolded = (next: Set<string>) => {
    setFoldedState(next);
    try {
      localStorage.setItem(keyOf(projectId), JSON.stringify([...next]));
    } catch {
      /* this visit only */
    }
  };
  return [folded, setFolded];
}
