import { buildStory } from './builder';
import type { StoryProject } from './isr';

// The story as it was when the writer brought it in: built again from the script text the project keeps
// (SourceDocument.text, word for word), the same way. Compared with the story now (compare.ts), it says what the writer
// changed here, which is what Download your script will carry back to their script.

/** The file name a story started from scratch is built from (see App's startBlank): there's no script to compare. */
export const BLANK_SOURCE = 'new-story.txt';

/** The story as imported, or null when there's nothing to compare with: started from scratch, or Ink kept as written. */
export async function asImported(project: StoryProject): Promise<StoryProject | null> {
  if (project.inkPassthrough !== undefined) return null;
  const sources = project.sources.filter((s) => s.text);
  if (!sources.length || sources.every((s) => s.fileName === BLANK_SOURCE)) return null;
  const { project: before } = await buildStory(
    sources.map((s) => ({ fileName: s.fileName, text: s.text, format: s.format })),
    // No title: a given title changes how a script's own "# Title" line is read, and the title isn't compared anyway.
    { mode: project.project.mode },
  );
  return before;
}
