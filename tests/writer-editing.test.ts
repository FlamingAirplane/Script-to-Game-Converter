import { describe, expect, it } from 'vitest';
import { addCharacter, addItem, nextSpeaker } from '../src/ui/projectOps';
import { build } from './helpers';

// Adding things while writing, without a detour: who speaks a new line, and characters and items made by name.

describe('adding while writing', () => {
  const line = (speakerId: string) => ({ type: 'dialogue' as const, speakerId, text: 'x', origin: 'source' as const });

  it('gives a new line to the other person in the conversation', () => {
    expect(nextSpeaker({ content: [line('mara'), line('tom')] }, 1, ['mara', 'tom'])).toBe('mara');
    expect(nextSpeaker({ content: [line('mara'), line('tom'), line('mara')] }, 2, ['mara', 'tom'])).toBe('tom');
    // Only one person has spoken so far: someone else.
    expect(nextSpeaker({ content: [line('mara')] }, 0, ['mara', 'tom'])).toBe('tom');
    // Nobody yet: the first character.
    expect(nextSpeaker({ content: [] }, -1, ['mara', 'tom'])).toBe('mara');
    // After an earlier line, not the end of the scene.
    expect(nextSpeaker({ content: [line('mara'), line('tom'), line('ann')] }, 0, ['mara', 'tom', 'ann'])).toBe('tom');
  });

  it('makes a character or an item from the name a writer types, or finds the one already there', async () => {
    const { project } = await build('MIRA\nHi.\n\n@item key "Brass Key"\n@passage a A\nHello.\n@end\n');
    const tom = addCharacter(project, 'Old Tom');
    expect(project.characters.find((c) => c.id === tom)!.displayName).toBe('OLD TOM');
    expect(addCharacter(project, 'old tom')).toBe(tom);
    expect(addCharacter(project, 'Mira')).toBe(project.characters[0].id);
    const lantern = addItem(project, 'Lantern');
    expect(project.items.find((i) => i.id === lantern)).toMatchObject({ displayName: 'Lantern', consumable: false });
    expect(addItem(project, 'brass key')).toBe('key');
    // An item never takes a scene's name (they share Ink's names).
    expect(addItem(project, 'a')).not.toBe('a');
  });
});
