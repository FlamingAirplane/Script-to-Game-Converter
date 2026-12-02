import { describe, expect, it } from 'vitest';
import { Story } from 'inkjs/full';
import { analyze } from '../src/core/analyzer';
import { conversationsOf, LEAVE, withWorld } from '../src/core/conversations';
import { buildRenpy } from '../src/core/export/renpy';
import { buildTwee } from '../src/core/export/twine';
import { generateInk } from '../src/core/inkgen';
import { processProject } from '../src/core/pipeline';
import { build } from './helpers';

// Conversations: a story in chunks the player starts from the world, connected by what they pick up (see conversations.ts).

export const BAR = `Title: Last Call

@item card "Member's Card"
@var heard = false
@var charm = 10

@conversation bartender The Bartender
BARTENDER
New face. Looking for work?

* [Ask about the back room] -> rumor
+ [Leave] -> LEAVE

@passage rumor
@set heard

BARTENDER
Members only. Talk to Vinnie.

@conversation vinnie Vinnie
@opens {heard}

VINNIE
Who told you about that?

+ [Flatter him] -> card @add charm 30
+ {charm >= 40} [Ask for a card] -> card
+ [Leave] -> leave

@passage card

VINNIE
Fine. Here.

@give card

@conversation back_room The Back Room
@opens {has card}

DEALER
Sit down.

@end
`;

/** Plays compiled Ink, always taking the choice whose text is first in `prefer` (else the first), until it ends. */
function play(json: string, prefer: string[], max = 60): { text: string; chose: string[] } {
  const story = new Story(json);
  let text = '';
  const chose: string[] = [];
  for (let n = 0; n < max; n++) {
    while (story.canContinue) text += story.Continue();
    if (!story.currentChoices.length) break;
    const pick = prefer.map((p) => story.currentChoices.findIndex((c) => c.text === p)).find((i) => i >= 0) ?? 0;
    chose.push(story.currentChoices[pick].text);
    story.ChooseChoiceIndex(pick);
  }
  return { text, chose };
}

describe('conversations', () => {
  it('reads @conversation, @opens and -> LEAVE, and starts in the world', async () => {
    const { project } = await build(BAR);
    expect(conversationsOf(project).map((c) => [c.id, c.title, c.opens.length])).toEqual([
      ['bartender', 'The Bartender', 0],
      ['vinnie', 'Vinnie', 1],
      ['back_room', 'The Back Room', 1],
    ]);
    // The bare id "heard" is a true/false variable, resolved like a choice's condition.
    expect(project.conversations![1].opens[0]).toEqual({ type: 'compare', variableId: 'heard', op: '==', value: true });
    expect(project.passages.map((p) => [p.id, p.conversation])).toEqual([
      ['bartender', 'bartender'],
      ['rumor', 'bartender'],
      ['vinnie', 'vinnie'],
      ['card', 'vinnie'],
      ['back_room', 'back_room'],
    ]);
    expect(project.project.startPassage).toBe(LEAVE);
    // The last passage of a conversation goes back to the world, and "leave" in any case is LEAVE.
    expect(project.passages.find((p) => p.id === 'rumor')!.divert).toBe(LEAVE);
    expect(project.passages.find((p) => p.id === 'card')!.divert).toBe(LEAVE);
    expect(project.passages.find((p) => p.id === 'vinnie')!.choices.map((c) => c.target)).toEqual(['card', 'card', LEAVE]);
    // A character cue straight after a marker line is dialogue.
    expect(project.passages[0].content[0]).toMatchObject({ type: 'dialogue', text: 'New face. Looking for work?' });
  });

  it('writes the world as a knot the conversations are offered from, while they are open', async () => {
    const { project } = await build(BAR);
    const { ink, info } = generateInk(project);
    expect(ink).toContain('-> world\n');
    expect(ink).toContain('// @conversation vinnie Vinnie\n=== vinnie ===');
    expect(ink).toContain('// @world\n=== world ===');
    expect(ink).toContain('Where to next? #world');
    expect(ink).toContain('+ {(heard == true)} [Vinnie #id:world_vinnie #conversation:vinnie]\n    -> vinnie');
    expect(info.world).toEqual({
      knot: 'world',
      conversations: [
        { id: 'bartender', title: 'The Bartender', opens: [] },
        { id: 'vinnie', title: 'Vinnie', opens: ['heard is yes'] },
        { id: 'back_room', title: 'The Back Room', opens: ["Member's Card"] },
      ],
    });
    expect(info.passages.find((p) => p.id === 'card')!.conversation).toBe('vinnie');
  });

  it('plays: what one conversation gives opens the next, and the finale ends the story', async () => {
    const { project } = await build(BAR);
    const r = processProject(project, [], { smokeRuns: 40 });
    expect(r.compile.ok).toBe(true);
    expect(r.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    expect(Object.keys(r.smoke!.endingsReached)).toEqual(['back_room']);
    const { text, chose } = play(r.compile.json!, ['The Back Room', 'Ask for a card', 'Flatter him', 'Vinnie', 'Ask about the back room', 'The Bartender']);
    expect(chose).toEqual(['The Bartender', 'Ask about the back room', 'Vinnie', 'Flatter him', 'The Back Room']);
    expect(text).toContain('DEALER: Sit down.');
  });

  it('finds a world nothing leads to, and a conversation with nowhere to start', async () => {
    const { project } = await build('@passage intro Intro\nHello.\n@end\n@conversation\n');
    project.conversations = [{ id: 'ghost', title: 'Ghost', opens: [] }];
    const codes = analyze(project).diagnostics.map((d) => d.code);
    expect(codes).toContain('CONVERSATION_NO_START');
    expect(codes).toContain('WORLD_UNREACHABLE');
    expect(codes).not.toContain('UNREACHABLE_PASSAGE');
  });

  it('opens onto the world from a story that begins in one line', async () => {
    const { project } = await build('@passage intro Intro\nYou arrive in town.\n\n@conversation mayor The Mayor\nMAYOR\nWelcome.\n\n@end\n');
    expect(project.project.startPassage).toBe('intro');
    expect(project.passages[0].divert).toBe(LEAVE);
    expect(
      withWorld(project)
        .passages.at(-1)!
        .choices.map((c) => c.target),
    ).toEqual(['mayor']);
  });

  it('leaves a story without conversations as it was', async () => {
    const { project } = await build('@passage a A\nHello.\n-> b\n@passage b B\nBye.\n@end\n');
    expect(withWorld(project)).toBe(project);
    expect(generateInk(project).info.world).toBeUndefined();
  });

  it('comes back from its own Ink as the same conversations', async () => {
    const { project } = await build(BAR);
    const { ink } = generateInk(project);
    const again = (await build(ink, 'bar.ink')).project;
    expect(again.project.startPassage).toBe(LEAVE);
    expect(again.passages.map((p) => p.id)).toEqual(project.passages.map((p) => p.id)); // no "world" passage
    expect(again.conversations).toEqual(project.conversations);
    expect(again.passages.map((p) => p.conversation)).toEqual(project.passages.map((p) => p.conversation));
    expect(again.passages.find((p) => p.id === 'vinnie')!.choices.map((c) => c.target)).toEqual(['card', 'card', LEAVE]);
    const noLines = (s: string) => s.replace(/ \(source line \d+\)/g, '');
    expect(noLines(generateInk(again).ink)).toBe(noLines(ink));
  });

  it('exports the world to Twine and Ren’Py', async () => {
    const { project } = await build(BAR);
    const story = processProject(project);
    const twee = buildTwee(story);
    expect(twee).toContain(':: The World');
    expect(twee).toMatch(/<<if \$heard is true>>\[\[Vinnie->/);
    const rpy = buildRenpy(story);
    expect(rpy).toContain('label p_world:');
  });
});
