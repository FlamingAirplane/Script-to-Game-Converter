import { describe, expect, it } from 'vitest';
import { asImported, BLANK_SOURCE } from '../src/core/asImported';
import { buildStory } from '../src/core/builder';
import { compareProjects } from '../src/core/compare';
import { prepareInput } from '../src/core/parsing/convert';
import { buildFdxScript } from '../src/core/export/fdxScript';
import { SAMPLES } from '../src/samples';

// "Since you brought it in": the story built again from the script the project keeps, compared with the story now.

describe('the story as it was brought in', () => {
  const archive = SAMPLES.find((s) => s.id === 'archive')!;

  it('is the same story when nothing was changed', async () => {
    for (const sample of SAMPLES) {
      const { project } = await buildStory([{ fileName: sample.fileName, text: sample.text }], { mode: sample.mode });
      const before = await asImported(project);
      expect(before, sample.name).not.toBeNull();
      expect(compareProjects(before!, project).passages, sample.name).toEqual([]);
    }
  });

  it('shows what was changed: an edited line, a new scene and a new character', async () => {
    const { project } = await buildStory([{ fileName: archive.fileName, text: archive.text }], { mode: archive.mode });
    const said = project.passages[0].content.find((b) => b.type === 'dialogue')!;
    if (said.type === 'dialogue') said.text = 'The archive is locked. Of course it is.';
    project.characters.push({ id: 'tom', displayName: 'TOM', aliases: [] });
    project.passages.push({ id: 'cellar', title: 'The Cellar', content: [{ type: 'dialogue', speakerId: 'tom', text: 'Mind the step.', origin: 'user_authored' }], choices: [], isEnding: true, origin: 'user_authored', review: 'approved' });
    const cmp = compareProjects((await asImported(project))!, project);
    expect(cmp.passages.map((p) => [p.id, p.status])).toEqual([
      ['archive_entry', 'changed'],
      ['cellar', 'added'],
    ]);
    expect(cmp.characters.added).toEqual(['TOM']);
  });

  it('works for a script that came in as a Final Draft file', async () => {
    const { project: original } = await buildStory([{ fileName: archive.fileName, text: archive.text }], { mode: archive.mode });
    const { project } = await buildStory([await prepareInput('archive.fdx', buildFdxScript(original))], { mode: 'structured' });
    expect(compareProjects((await asImported(project))!, project).passages).toEqual([]);
  });

  it('has nothing to compare with for a story started from scratch, or Ink kept as written', async () => {
    const { project: blank } = await buildStory([{ fileName: BLANK_SOURCE, text: '@passage opening Opening\n@end\n' }], { mode: 'structured' });
    expect(await asImported(blank)).toBeNull();
    const { project: kept } = await buildStory([{ fileName: 'a.ink', text: 'Hello.\n-> END\n', inkMode: 'keep' }], { mode: 'structured' });
    expect(await asImported(kept)).toBeNull();
  });
});
