import { describe, expect, it } from 'vitest';
import { startActAt } from '../src/core/acts';
import { foldGroups } from '../src/core/scenes';
import { build } from './helpers';

// Groups of passages that fold, in Review's contents and on the story map alike (see foldGroups and useFolded).

const LINEAR = '@passage a A\nOne.\n@passage b B\nTwo.\n@passage c C\nThree.\n@passage d D\nFour.\n@end\n';

describe('groups that fold', () => {
  it('splits a long run of passages into named groups (acts), the story playing the same', async () => {
    const { project } = await build(LINEAR);
    expect(foldGroups(project).kind).toBe('scene');
    startActAt(project, 'a', 'The Start');
    expect(project.passages.map((p) => p.act)).toEqual(['the_start', 'the_start', 'the_start', 'the_start']);
    startActAt(project, 'c', 'The Middle');
    expect(project.passages.map((p) => p.act)).toEqual(['the_start', 'the_start', 'the_middle', 'the_middle']);
    startActAt(project, 'b', 'Aside');
    expect(project.passages.map((p) => p.act)).toEqual(['the_start', 'aside', 'the_middle', 'the_middle']);
    expect(project.acts!.map((a) => a.id)).toEqual(['the_start', 'aside', 'the_middle']);
    expect(foldGroups(project)).toEqual({
      kind: 'act',
      groups: [
        { id: 'the_start', title: 'The Start', members: ['a'] },
        { id: 'aside', title: 'Aside', members: ['b'] },
        { id: 'the_middle', title: 'The Middle', members: ['c', 'd'] },
      ],
    });
  });

  it('folds by conversation when the story has conversations', async () => {
    const { project } = await build('@conversation x X\nHi.\n@passage x2 X2\nMore.\n-> LEAVE\n@conversation y Y\nBye.\n@end\n');
    expect(foldGroups(project)).toEqual({
      kind: 'conversation',
      groups: [
        { id: 'x', title: 'X', members: ['x', 'x2'] },
        { id: 'y', title: 'Y', members: ['y'] },
      ],
    });
  });
});
