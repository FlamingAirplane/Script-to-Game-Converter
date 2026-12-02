import { describe, expect, it } from 'vitest';
import { Story } from 'inkjs/full';
import { analyze } from '../src/core/analyzer';
import { conversationMap, conversationsOf, LEAVE, withWorld } from '../src/core/conversations';
import { ADAPTERS } from '../src/core/export';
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

describe('what the player learns', () => {
  const SCRIPT = `@conversation bartender The Bartender
BARTENDER
Members only.

@learn back_room "The back room runs a card game, members only."
+ [Ask who to see] -> LEAVE @learn vinnie_name
+ [Leave] -> LEAVE

@conversation vinnie Vinnie
@opens {knows back_room}
VINNIE
Who told you?

+ {knows vinnie_name} [Use his name] -> END
+ [Leave] -> LEAVE
`;

  it('declares clues with @learn, gives them there, and tests them with knows', async () => {
    const { project, diagnostics } = await build(SCRIPT);
    expect(project.items.map((i) => [i.id, i.displayName, i.clue])).toEqual([
      ['back_room', 'The back room runs a card game, members only.', true],
      ['vinnie_name', 'Vinnie Name', true],
    ]);
    expect(project.passages[0].content.at(-1)).toMatchObject({ type: 'effect', effect: { type: 'give_item', itemId: 'back_room' } });
    expect(project.passages[0].choices[0].effects).toEqual([{ type: 'give_item', itemId: 'vinnie_name' }]);
    expect(project.conversations![1].opens).toEqual([{ type: 'has_item', itemId: 'back_room' }]);
    expect(diagnostics.map((d) => d.code)).toContain('ITEM_AUTO_DECLARED'); // vinnie_name, learned only by a choice
  });

  it('writes clues to the Ink and the Journal, in words, and reads them back', async () => {
    const { project } = await build(SCRIPT);
    const { ink, info } = generateInk(project);
    expect(ink).toContain('VAR has_back_room = false // The back room runs a card game, members only. (clue)');
    expect(info.journal).toEqual([
      { variable: 'has_back_room', text: 'The back room runs a card game, members only.' },
      { variable: 'has_vinnie_name', text: 'Vinnie Name' },
    ]);
    expect(info.world!.conversations[1].opens).toEqual(['knowing “The back room runs a card game, members only.”']);
    expect(info.gated.find((g) => g.text === 'Use his name')!.requirements[0].words).toBe('knowing “Vinnie Name”');
    const again = (await build(ink, 'x.ink')).project;
    expect(again.items.map((i) => [i.id, i.displayName, i.clue])).toEqual(project.items.map((i) => [i.id, i.displayName, i.clue]));
  });

  it('plays: what the bartender lets slip opens Vinnie', async () => {
    const { project } = await build(SCRIPT);
    const r = processProject(project, [], { smokeRuns: 30 });
    expect(r.compile.ok).toBe(true);
    const { chose } = play(r.compile.json!, ['Use his name', 'Vinnie', 'Ask who to see', 'The Bartender']);
    expect(chose).toEqual(['The Bartender', 'Ask who to see', 'Vinnie', 'Use his name']);
  });

  it('says when nothing ever tells the player what a conversation needs', async () => {
    const { project } = await build('@item secret "The code is 42" \n@conversation a A\nHi.\n-> LEAVE\n@conversation b B\n@opens {has secret}\nYo.\n@end\n');
    project.items[0].clue = true;
    const d = analyze(project).diagnostics.find((x) => x.code === 'ITEM_NEVER_ACQUIRED')!;
    expect(d.message).toContain('Nothing ever tells the player “The code is 42”');
  });
});

describe('the conversation map', () => {
  it('says what links the conversations, and the round each opens in', async () => {
    const { project } = await build(BAR);
    const map = conversationMap(project);
    expect(map.nodes.map((n) => [n.id, n.round, n.ends])).toEqual([
      ['bartender', 0, false],
      ['vinnie', 1, false],
      ['back_room', 2, true],
    ]);
    expect(map.edges).toEqual([
      { from: 'bartender', to: 'vinnie', link: { kind: 'variable', id: 'heard' } },
      { from: 'vinnie', to: 'back_room', link: { kind: 'item', id: 'card' } },
    ]);
    expect(analyze(project).diagnostics.map((d) => d.code)).not.toContain('CONVERSATION_NEVER_OPENS');
  });

  it('counts what an opening outside the conversations gives', async () => {
    const { project } = await build('@item badge "Badge"\n@passage intro Intro\nHere.\n@give badge\n-> LEAVE\n@conversation desk The Desk\n@opens {has badge}\nHi.\n@end\n');
    const map = conversationMap(project);
    expect(map.opening).toEqual([{ kind: 'item', id: 'badge' }]);
    expect(map.edges).toEqual([{ from: '', to: 'desk', link: { kind: 'item', id: 'badge' } }]);
    expect(map.nodes[0].round).toBe(0);
  });

  it('finds a conversation that needs what only it gives, and the finale that never opens', async () => {
    const { project } = await build(BAR.replace('@give card', '').replace('@opens {has card}', '@opens {has card}\n@give card'));
    const d = analyze(project).diagnostics;
    const never = d.find((x) => x.code === 'CONVERSATION_NEVER_OPENS')!;
    expect(never.entityId).toBe('back_room');
    expect(never.message).toBe('“The Back Room” can never open: it needs Member\'s Card, which only this conversation itself gives.');
    expect(d.find((x) => x.code === 'FINALE_NEVER_OPENS')!.message).toBe('No order of conversations reaches an ending: “The Back Room” ends the story but never opens.');
  });

  it('finds a chain: one never opens, so what it gives never comes', async () => {
    const { project } = await build(BAR.replace('@opens {heard}', '@opens {charm >= 99}'));
    const d = analyze(project).diagnostics.filter((x) => x.code === 'CONVERSATION_NEVER_OPENS');
    expect(d.map((x) => x.entityId)).toEqual(['vinnie', 'back_room']);
    expect(d[1].message).toContain('which only “Vinnie” gives');
  });
});

describe('conversations in the engines', () => {
  it('gives Unity the world, the conversations, the Journal and a Conversation Trigger', async () => {
    const { project } = await build(BAR.replace('@set heard', '@set heard\n@learn tip "Vinnie hands out the cards."'));
    const story = processProject(project);
    const unity = await ADAPTERS.unity.export(story, { engine: 'unity', projectName: 'Bar', engineVersion: '6000.0', integrationRef: 'v1.2.3', includeDemo: false });
    const u = (end: string) => String(unity.files.find((f) => f.path.endsWith(end))!.content);
    const info = u('StoryInfo.cs');
    expect(info).toContain('public const string WorldKnot = "world";');
    expect(info).toContain('public static readonly string[] Conversations = { "bartender", "vinnie", "back_room" };');
    expect(info).toContain('public static readonly string[] ConversationNeeds = { "", "heard is yes", "Member\'s Card" };');
    expect(info).toContain('public static readonly string[] PassageConversations = { "bartender", "bartender", "vinnie", "vinnie", "back_room", "" };');
    expect(info).toContain('public static readonly string[] JournalTexts = { "Vinnie hands out the cards." };');
    expect(u('NarrativeController.cs')).toContain('public bool StartConversation(string conversation)');
    expect(u('NarrativeConversationTrigger.cs')).toContain('[StoryConversation, Tooltip(');
    expect(u('StoryPointDrawers.cs')).toContain('[CustomPropertyDrawer(typeof(StoryConversationAttribute))]');
  });

  it('gives Unreal the world, the conversations and the Journal in StoryInfo.json, and a Conversation Trigger', async () => {
    const { project } = await build(BAR);
    const story = processProject(project);
    const unreal = await ADAPTERS.unreal.export(story, { engine: 'unreal', projectName: 'Bar', engineVersion: '5.7', integrationRef: 'v1.2.3', includeDemo: false });
    const r = (end: string) => String(unreal.files.find((f) => f.path.endsWith(end))!.content);
    const data = JSON.parse(r('StoryInfo.json'));
    expect(data.world.knot).toBe('world');
    expect(data.world.conversations.map((c: { id: string }) => c.id)).toEqual(['bartender', 'vinnie', 'back_room']);
    expect(data.passages.find((p: { id: string }) => p.id === 'card').conversation).toBe('vinnie');
    expect(data.reservedTags).toEqual(expect.arrayContaining(['world', 'conversation']));
    expect(r('NarrativeConversationTrigger.h')).toContain('UNarrativeConversationTriggerComponent : public UActorComponent');
    expect(r('NarrativeBridgeComponent.h')).toContain('bool StartConversation(const FString& Conversation);');
  });
});

describe('stats, costs, lines under a condition, and seen', () => {
  const SCRIPT = `@stat charm "Charm" = 10
@item card "Card"

@conversation bartender The Bartender

@if {seen bartender}
BARTENDER
Back again?
@else
BARTENDER
New face.
@endif

@if {charm >= 20}
BARTENDER
Looking sharp tonight.
@endif

+ [Buy a drink] -> LEAVE @cost charm 5
+ [Flirt] -> LEAVE @add charm 15
+ {charm >= 30} [Ask for a card] -> card

@passage card
@give card
BARTENDER
Here.
@end
`;

  it('reads @stat, @cost, @if/@else/@endif and seen', async () => {
    const { project, diagnostics } = await build(SCRIPT);
    expect(diagnostics.filter((d) => d.severity === 'warning' || d.severity === 'error')).toEqual([]);
    expect(project.variables).toEqual([{ id: 'charm', type: 'int', initial: 10, stat: 'Charm', origin: 'source' }]);
    const bar = project.passages[0];
    expect(bar.choices[0].conditions).toEqual([{ type: 'compare', variableId: 'charm', op: '>=', value: 5 }]);
    expect(bar.choices[0].effects).toEqual([{ type: 'add_var', variableId: 'charm', amount: -5 }]);
    const lines = bar.content.flatMap((b) => (b.type === 'dialogue' ? [[b.text, b.when]] : []));
    expect(lines).toEqual([
      ['Back again?', [{ type: 'seen', passageId: 'bartender' }]],
      ['New face.', [{ type: 'not', condition: { type: 'seen', passageId: 'bartender' } }]],
      ['Looking sharp tonight.', [{ type: 'compare', variableId: 'charm', op: '>=', value: 20 }]],
    ]);
  });

  it('plays seen as a variable set on leaving, and lines under conditions as Ink conditional blocks', async () => {
    const { project } = await build(SCRIPT);
    const { ink, info } = generateInk(project);
    expect(ink).toContain('VAR charm = 10 // stat: Charm');
    expect(ink).toContain('VAR seen_bartender = false // seen: bartender');
    expect(ink).toContain('{(seen_bartender == true):\nBARTENDER: Back again? #speaker:bartender');
    expect(ink).toContain('{(not (seen_bartender == true)):\nBARTENDER: New face.');
    expect(ink).toMatch(/\[Flirt #id:[\w-]+\]\n {4}~ charm \+= 15\n {4}~ seen_bartender = true\n {4}-> world/);
    expect(info.stats).toEqual([{ variable: 'charm', label: 'Charm' }]);
    expect(info.variables).toEqual(['charm']); // the generated one isn't the game's to change
    expect(info.lines.map((l) => l.path)).toEqual(['card.line_bartender_here']); // no start at a line under a condition
    const r = processProject(project, [], { smokeRuns: 30 });
    expect(r.compile.ok).toBe(true);
    const story = new Story(r.compile.json!);
    const said: string[] = [];
    const pick = (t: string) => story.ChooseChoiceIndex(story.currentChoices.findIndex((c) => c.text === t));
    const read = () => {
      while (story.canContinue) said.push(story.Continue()!.trim());
    };
    read();
    pick('The Bartender');
    read();
    pick('Flirt');
    read();
    pick('The Bartender');
    read();
    expect(said.filter((l) => l.startsWith('BARTENDER'))).toEqual(['BARTENDER: New face.', 'BARTENDER: Back again?', 'BARTENDER: Looking sharp tonight.']);
  });

  it('comes back from its own Ink and Twine with the same conditions', async () => {
    const { project } = await build(SCRIPT);
    const again = (await build(generateInk(project).ink, 'x.ink')).project;
    const logic = (p: typeof project) => p.passages.map((x) => [x.content.map((b) => ('when' in b ? (b.when ?? null) : null)), x.choices.map((c) => [c.conditions, c.effects])]);
    expect(logic(again)).toEqual(logic(project));
    expect(again.variables).toEqual(project.variables);
    const twee = buildTwee(processProject(project));
    expect(twee).toContain('<<if $seen_bartender is true>>\\');
    const back = (await build(twee, 'x.twee')).project;
    const lines = (p: typeof project) => p.passages[0].content.flatMap((b) => (b.type === 'dialogue' ? [b.text] : []));
    expect(lines(back)).toEqual(lines(project));
    expect(back.passages[0].content.filter((b) => 'when' in b && b.when).length).toBe(3);
  });

  it('finds a seen of a passage that does not exist', async () => {
    const { project } = await build('@passage a A\n@if {seen nowhere}\nHi.\n@endif\n@end\n');
    expect(analyze(project).diagnostics.map((d) => d.code)).toContain('SEEN_UNKNOWN_PASSAGE');
  });

  it('gives Unity and Unreal the stats', async () => {
    const { project } = await build(SCRIPT);
    const story = processProject(project);
    const unity = await ADAPTERS.unity.export(story, { engine: 'unity', projectName: 'Bar', engineVersion: '6000.0', integrationRef: 'v1.2.3', includeDemo: false });
    const info = String(unity.files.find((f) => f.path.endsWith('StoryInfo.cs'))!.content);
    expect(info).toContain('public static readonly string[] StatVariables = { "charm" };');
    expect(info).toContain('public static readonly string[] StatLabels = { "Charm" };');
    const unreal = await ADAPTERS.unreal.export(story, { engine: 'unreal', projectName: 'Bar', engineVersion: '5.7', integrationRef: 'v1.2.3', includeDemo: false });
    expect(JSON.parse(String(unreal.files.find((f) => f.path.endsWith('StoryInfo.json'))!.content)).stats).toEqual([{ variable: 'charm', label: 'Charm' }]);
  });
});
