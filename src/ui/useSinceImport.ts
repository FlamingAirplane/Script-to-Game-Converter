import { useEffect, useState } from 'react';
import { asImported } from '../core/asImported';
import { compareProjects, type StoryComparison } from '../core/compare';
import type { StoryProject } from '../core/isr';

// What the writer changed since the script came in (see asImported): used by Export's "Your script" card and by
// Review's contents, which mark the scenes that are new or changed.

// The imported story only depends on the script and how it was read, so it's built once for them, not at every edit.
let built: { key: string; before: Promise<StoryProject | null> } | undefined;

function imported(project: StoryProject): Promise<StoryProject | null> {
  const key = JSON.stringify([project.project.mode, project.inkPassthrough !== undefined, project.sources.map((s) => [s.fileName, s.sha256])]);
  if (built?.key !== key) built = { key, before: asImported(project) };
  return built.before;
}

/**
 * The comparison of the story as imported with the story now. null: nothing to compare with (started from scratch, or
 * Ink kept as written). undefined: still working it out. Worked out a moment after the story stops changing, so typing
 * isn't slowed by it.
 */
export function useSinceImport(project: StoryProject): StoryComparison | null | undefined {
  const [changes, setChanges] = useState<StoryComparison | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      void imported(project).then(
        (before) => live && setChanges(before ? compareProjects(before, project) : null),
        () => live && setChanges(null),
      );
    }, 600);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [project]);
  return changes;
}
