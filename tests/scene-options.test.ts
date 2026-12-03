import { describe, expect, it } from 'vitest';
import { sceneChoices, sceneLabel } from '../src/ui/SceneOptions';
import { build } from './helpers';

// Scene dropdowns in a long story: grouped under their conversation (or act), each scene by its own title.

const scenes = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `@passage ${prefix}${i} ${prefix.toUpperCase()} ${i}\nHello.\n@end\n`).join('\n');

describe('scene dropdowns', () => {
  it('lists a short story flat', async () => {
    const { project } = await build(scenes('a', 5));
    const groups = sceneChoices(project);
    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe('');
    expect(groups[0].scenes.map((p) => p.id)).toEqual(['a0', 'a1', 'a2', 'a3', 'a4']);
    // Leaving out the scene being edited.
    expect(sceneChoices(project, 'a2')[0].scenes.map((p) => p.id)).not.toContain('a2');
  });

  it('groups a long story by conversation, with the rest at the end', async () => {
    const text = `@conversation bar The Bar\n${scenes('b', 7)}\n@conversation\n@conversation dock The Dock\n${scenes('d', 6)}\n@conversation\n${scenes('x', 2)}`;
    const { project } = await build(text);
    const groups = sceneChoices(project);
    expect(groups.map((g) => [g.label, g.scenes.length])).toEqual([
      // Each conversation also has its own first scene, made by @conversation.
      ['💬 The Bar', 8],
      ['💬 The Dock', 7],
      ['In no conversation', 2],
    ]);
  });

  it('lists a long story of single scenes flat, not one group per scene', async () => {
    const { project } = await build(scenes('s', 15));
    expect(sceneChoices(project)).toHaveLength(1);
  });

  it('tells apart two scenes with the same title by id', async () => {
    const { project } = await build('@passage one Twin\nA.\n@end\n@passage two Twin\nB.\n@end\n@passage three Solo\nC.\n@end\n');
    expect(project.passages.map((p) => sceneLabel(project, p))).toEqual(['Twin (one)', 'Twin (two)', 'Solo']);
  });
});
