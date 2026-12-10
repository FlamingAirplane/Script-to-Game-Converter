import { describe, expect, it } from 'vitest';
import { reviewAll } from '../src/core/adapt';
import { buildStory } from '../src/core/builder';
import { buildFountainScript } from '../src/core/export/fountainScript';
import { buildFdxScript } from '../src/core/export/fdxScript';
import { buildDocxScript, docxBody } from '../src/core/export/docxScript';
import { prepareInput } from '../src/core/parsing/convert';
import { isActive, type ContentBlock, type StoryProject } from '../src/core/isr';
import { SAMPLES } from '../src/samples';

// Download your script: the story written back as a Fountain screenplay with Pen to Ink's notes. Imported again
// ("As I wrote it"), it must give back the same story: everything a script can say, compared below. (Not compared:
// ids of lines and choices, which are made afresh; where each line came from; pictures, voices and map positions,
// which stay in the project.)

const fromFountain = async (project: StoryProject) => (await buildStory([{ fileName: 'story.fountain', text: buildFountainScript(project) }], { mode: 'structured' })).project;
/** Through Final Draft: the .fdx file read the way the app reads a dropped one. */
const fromFdx = async (project: StoryProject) => (await buildStory([await prepareInput('story.fdx', buildFdxScript(project))], { mode: 'structured' })).project;
/** Through Word: the .docx file read the way the app reads a dropped one. */
const fromDocx = async (project: StoryProject) => (await buildStory([await prepareInput('story.docx', await buildDocxScript(project))], { mode: 'structured' })).project;
/** Every download must give the story back. */
const formats = [
  ['Fountain', fromFountain],
  ['Final Draft', fromFdx],
  ['Word', fromDocx],
] as const;
const again = fromFountain;

function block(b: ContentBlock, names: Map<string, string>) {
  const when = 'when' in b && b.when?.length ? { when: b.when } : {};
  switch (b.type) {
    case 'dialogue':
      return { type: b.type, who: names.get(b.speakerId), text: b.text, ...(b.parenthetical ? { parenthetical: b.parenthetical } : {}), ...(b.extension ? { extension: b.extension } : {}), ...when };
    case 'action':
    case 'transition':
      return { type: b.type, text: b.text, ...when };
    case 'note':
    case 'unsupported':
      return { type: 'note', text: b.text };
    case 'effect':
      return { type: b.type, effect: b.effect, ...when };
    case 'pause':
      return { type: b.type };
    case 'exit':
      return { type: b.type, name: b.name, ...(b.note ? { note: b.note } : {}) };
    case 'cue':
      return { type: b.type, name: b.name, ...(b.value ? { value: b.value } : {}) };
  }
}

/** What a script can carry, in a form two versions of a story can be compared by. */
function story(p: StoryProject) {
  const names = new Map(p.characters.map((c) => [c.id, c.displayName]));
  return {
    title: p.project.title,
    author: p.project.author,
    start: p.project.startPassage,
    items: p.items.map((i) => ({ id: i.id, name: i.displayName, consumable: i.consumable, clue: !!i.clue })),
    variables: p.variables.filter((v) => !v.seen).map((v) => ({ id: v.id, type: v.type, initial: v.initial, stat: v.stat })),
    acts: (p.acts ?? []).map((a) => ({ id: a.id, title: a.title })),
    conversations: (p.conversations ?? []).map((c) => ({ id: c.id, opens: c.opens })),
    passages: Object.fromEntries(
      p.passages.map((x) => [
        x.id,
        {
          title: x.title,
          heading: x.sceneHeading,
          cutscene: !!x.cutscene,
          act: x.act,
          conversation: x.conversation,
          ending: x.isEnding || x.divert === 'END',
          divert: x.divert === 'END' ? undefined : x.divert,
          content: x.content.filter((b) => b.type !== 'effect' || b.review === undefined || isActive(b.review)).map((b) => block(b, names)),
          choices: x.choices.filter((c) => isActive(c.review)).map((c) => ({ text: c.text, target: c.target, conditions: c.conditions, effects: c.effects, once: c.once, forced: !!c.forced })),
        },
      ]),
    ),
  };
}

describe('Download your script', () => {
  for (const [format, back] of formats)
    for (const sample of SAMPLES)
      it(`gives back the same story (${format}): ${sample.name}`, async () => {
        const { project } = await buildStory([{ fileName: sample.fileName, text: sample.text }], { mode: sample.mode });
        // Suggestions the writer kept are part of the story; the ones still waiting aren't written.
        const kept = structuredClone(project);
        reviewAll(kept, 'approved');
        for (const p of [project, kept]) expect(story(await back(p))).toEqual(story(p));
      });

  it('keeps what was changed in Pen to Ink: edited lines, a new scene and choice, a new character', async () => {
    const sample = SAMPLES.find((s) => s.id === 'archive')!;
    const { project } = await buildStory([{ fileName: sample.fileName, text: sample.text }], { mode: sample.mode });
    const first = project.passages[0];
    const said = first.content.find((b) => b.type === 'dialogue')!;
    if (said.type === 'dialogue') said.text = 'The archive is locked. Of course it is.';
    project.characters.push({ id: 'old_tom', displayName: 'OLD TOM', aliases: [] });
    project.passages.push({
      id: 'cellar',
      title: 'The Cellar',
      sceneHeading: 'INT. CELLAR - NIGHT',
      content: [
        { type: 'action', text: 'WATER EVERYWHERE.', origin: 'user_authored' },
        { type: 'action', text: 'Something floats past.', origin: 'user_authored' },
        { type: 'dialogue', speakerId: 'old_tom', text: 'Mind the step.', parenthetical: 'whispering', origin: 'user_authored' },
        { type: 'transition', text: 'CUT TO:', origin: 'user_authored' },
      ],
      choices: [],
      isEnding: true,
      origin: 'user_authored',
      review: 'approved',
    });
    first.choices.push({ id: 'down', text: 'Go down to the cellar', target: 'cellar', conditions: [{ type: 'not', condition: { type: 'has_item', itemId: project.items[0].id } }], effects: [], once: true, origin: 'user_authored', review: 'approved' });
    for (const [, back] of formats) expect(story(await back(project))).toEqual(story(project));
    const text = buildFountainScript(project);
    expect(text).toContain('The archive is locked. Of course it is.');
    // Narration in capitals is marked as narration, so it isn't read as a character's name.
    expect(text).toContain('\n!WATER EVERYWHERE.\n');
    expect(text).toMatch(/@passage cellar The Cellar\n\.INT\. CELLAR - NIGHT/);
  });

  it('keeps the rarer things: acts, cutscenes, pauses, exits, cues, @if with @else, emphasis, voice-over', async () => {
    const script = `Title: Odds
Author: A. Writer

@var brave = false
@stat nerve "Nerve" = 3
@item lamp "Old Lamp" consumable
@start hall

@act one The Night

@passage gate The Gate
@cutscene

MIRA (V.O.)
We never should have come.

@passage hall The Hall

The hall is **very** dark.

@if {has lamp} {nerve >= 2}
MIRA
I can see the stairs.
@else
MIRA
I can't see a thing.
@endif

@pause

@cue music low drone
@exit wolf_fight The wolves attack.

+ {brave == true or nerve > 4} [Run] -> gate @set brave = true @add nerve -1
* [Wait] -> END

@act

@passage after After

Nothing moves.
`;
    const { project } = await buildStory([{ fileName: 'odds.fountain', text: script }], { mode: 'structured' });
    // A character named in the app, not in capitals.
    project.characters.push({ id: 'tom', displayName: 'Old Tom', aliases: [] });
    project.passages[2].content.push({ type: 'dialogue', speakerId: 'tom', text: 'Still here.', origin: 'user_authored' });
    for (const [, back] of formats) expect(story(await back(project))).toEqual(story(project));
    expect(buildFountainScript(project)).toContain('\n@Old Tom\n');
  });

  it('writes a plain screenplay for a story without choices: no notes it doesn’t need', async () => {
    const { project } = await buildStory([{ fileName: 'a.fountain', text: 'Title: Plain\n\nINT. KITCHEN - DAY\n\nMira pours tea.\n\nMIRA\nSit down.\n\nEXT. GARDEN - NIGHT\n\nRain.\n' }], { mode: 'structured' });
    const text = buildFountainScript(project);
    expect(text).not.toMatch(/->|@end|@start/);
    expect(story(await again(project))).toEqual(story(project));
  });
});

describe('Download your script as Final Draft', () => {
  it('uses Final Draft’s own elements, and General paragraphs for the notes', async () => {
    const sample = SAMPLES.find((x) => x.id === 'archive')!;
    const { project } = await buildStory([{ fileName: sample.fileName, text: sample.text }], { mode: sample.mode });
    project.project.author = 'A. Writer & Co';
    const fdx = buildFdxScript(project);
    expect(fdx).toMatch(/^<\?xml/);
    expect(fdx).toContain('<Paragraph Type="Character"><Text>MIRA</Text></Paragraph>');
    expect(fdx).toContain('<Paragraph Type="Dialogue"><Text>The archive is locked.</Text></Paragraph>');
    expect(fdx).toContain('<Paragraph Type="General"><Text>@passage find_key Reading Room</Text></Paragraph>');
    expect(fdx).toContain('<Paragraph Type="General"><Text>+ {has archive_key} [Open the archive] -&gt; archive_inside @take archive_key</Text></Paragraph>');
    // The title page: its title and, after "Written by", the author (with & escaped).
    expect(fdx).toContain('<Text>A. Writer &amp; Co</Text>');
    expect((await fromFdx(project)).project.author).toBe('A. Writer & Co');
  });

  it('keeps bold and italic as Final Draft styles', async () => {
    const { project } = await buildStory([{ fileName: 'a.fountain', text: 'INT. HALL - NIGHT\n\nThe hall is **very** *dark*.\n' }], { mode: 'structured' });
    expect(buildFdxScript(project)).toContain('<Text>The hall is </Text><Text Style="Bold">very</Text><Text> </Text><Text Style="Italic">dark</Text><Text>.</Text>');
  });
});

describe('Download your script as Word', () => {
  it('uses screenplay styles, General paragraphs for the notes, and a Title/Author title page', async () => {
    const sample = SAMPLES.find((x) => x.id === 'archive')!;
    const { project } = await buildStory([{ fileName: sample.fileName, text: sample.text }], { mode: sample.mode });
    project.project.author = 'A. Writer & Co';
    const body = docxBody(project).join('\n');
    expect(body).toContain('<w:pStyle w:val="Character"/></w:pPr><w:r><w:t xml:space="preserve">MIRA</w:t></w:r>');
    expect(body).toContain('<w:pStyle w:val="General"/></w:pPr><w:r><w:t xml:space="preserve">@passage find_key Reading Room</w:t></w:r>');
    expect(body).toContain('Title: The Locked Archive</w:t><w:br/><w:t xml:space="preserve">Author: A. Writer &amp; Co');
    const back = await fromDocx(project);
    expect(back.project.title).toBe('The Locked Archive');
    expect(back.project.author).toBe('A. Writer & Co');
  });

  it('keeps bold, italic and underline as Word formatting', async () => {
    const { project } = await buildStory([{ fileName: 'a.fountain', text: 'INT. HALL - NIGHT\n\nThe hall is **very** *dark* and _cold_.\n' }], { mode: 'structured' });
    const body = docxBody(project).join('');
    expect(body).toContain('<w:rPr><w:b/></w:rPr><w:t xml:space="preserve">very</w:t>');
    expect(body).toContain('<w:rPr><w:i/></w:rPr><w:t xml:space="preserve">dark</w:t>');
    expect(body).toContain('<w:rPr><w:u w:val="single"/></w:rPr><w:t xml:space="preserve">cold</w:t>');
  });
});
