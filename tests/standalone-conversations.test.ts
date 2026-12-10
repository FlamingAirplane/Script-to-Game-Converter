import { describe, expect, it } from 'vitest';
import { Story } from 'inkjs/full';
import { analyze } from '../src/core/analyzer';
import { buildPlayableHtml } from '../src/core/export';
import { buildFountainScript } from '../src/core/export/fountainScript';
import { buildFdxScript } from '../src/core/export/fdxScript';
import { buildDocxScript } from '../src/core/export/docxScript';
import { prepareInput } from '../src/core/parsing/convert';
import { buildStory } from '../src/core/builder';
import { processProject } from '../src/core/pipeline';
import { build } from './helpers';

// Conversations that stand on their own (@standalone, or Story settings): the game starts each one, so none has to be
// reached from the start, opened by another, or lead to an ending; and each can be played by itself.

// Three people the player can talk to in any order. Mara opens only with a pass the game gives (no conversation gives
// it); nobody's conversation ends the story.
const SCRIPT = `@standalone
@item pass "Dock Pass"

@conversation tomas Tomas
TOMAS
Fish's fresh today.
+ [Buy some] -> LEAVE
+ [Walk on] -> LEAVE

@conversation mara Mara
@opens {has pass}
MARA
You're cleared for the dock.
+ {has pass} [Show the pass] -> LEAVE
+ [Leave] -> LEAVE

@conversation iris Iris
IRIS
Lovely evening.
`;

const codes = (text: string) => build(text).then(({ project }) => analyze(project).diagnostics.map((d) => `${d.severity}:${d.code}`));

describe('conversations that stand on their own', () => {
  it('reads @standalone, and only in a story with conversations', async () => {
    expect((await build(SCRIPT)).project.standaloneConversations).toBe(true);
    expect((await build('@standalone\n@passage a A\nHi.\n@end\n')).project.standaloneConversations).toBeUndefined();
  });

  it('doesn’t ask for links between them: every conversation is a beginning', async () => {
    const linked = await codes(SCRIPT.replace('@standalone\n', ''));
    // As one story: Mara can never open (nothing gives the pass), and there's no ending.
    expect(linked).toEqual(expect.arrayContaining(['warning:CONVERSATION_NEVER_OPENS', 'warning:NO_REACHABLE_ENDING']));
    const alone = await codes(SCRIPT);
    for (const code of ['CONVERSATION_NEVER_OPENS', 'FINALE_NEVER_OPENS', 'NO_REACHABLE_ENDING', 'WORLD_UNREACHABLE', 'UNREACHABLE_PASSAGE']) expect(alone.join(' ')).not.toContain(code);
    // The pass the game gives: a note, not a warning.
    expect(alone).toContain('info:ITEM_NEVER_ACQUIRED');
    expect(alone.filter((c) => c.startsWith('warning') || c.startsWith('error'))).toEqual([]);
  });

  it('still finds a scene nothing leads to, even inside a conversation', async () => {
    const { project } = await build(`${SCRIPT}\n@passage orphan Orphan\nNobody comes here.\n@end\n`);
    // (The orphan follows Iris, so Iris goes on to it: cut that link to leave it unreached.)
    project.passages.find((p) => p.id === 'iris')!.divert = 'LEAVE';
    delete project.passages.find((p) => p.id === 'iris')!.flowDefault;
    expect(analyze(project).diagnostics.map((d) => d.code)).toContain('UNREACHABLE_PASSAGE');
  });

  it('keeps @standalone in both script downloads', async () => {
    const { project } = await build(SCRIPT);
    expect(buildFountainScript(project)).toMatch(/^@standalone$/m);
    expect((await buildStory([{ fileName: 's.fountain', text: buildFountainScript(project) }], { mode: 'structured' })).project.standaloneConversations).toBe(true);
    expect((await buildStory([await prepareInput('s.fdx', buildFdxScript(project))], { mode: 'structured' })).project.standaloneConversations).toBe(true);
    expect((await buildStory([await prepareInput('s.docx', await buildDocxScript(project))], { mode: 'structured' })).project.standaloneConversations).toBe(true);
  });

  it('plays any conversation by itself from the one Ink story, back to the world at its end', async () => {
    const { project } = await build(SCRIPT);
    const story = processProject(project);
    const s = new Story(story.compile.json!);
    s.ChoosePathString('mara');
    expect(s.ContinueMaximally()).toContain("You're cleared for the dock.");
    // In the game the pass comes from the game: with it, the choice is there, and it goes back to the world.
    const t = new Story(story.compile.json!);
    t.variablesState.$('has_pass', true);
    t.ChoosePathString('mara');
    t.ContinueMaximally();
    expect(t.currentChoices.map((c) => c.text)).toEqual(['Show the pass', 'Leave']);
    t.ChooseChoiceIndex(0);
    t.Continue();
    expect(t.currentTags).toContain('world');
  });

  it('offers each conversation on the playable page’s title page', async () => {
    const { project } = await build(SCRIPT);
    const html = buildPlayableHtml(processProject(project), '/* ink */');
    expect(html).toContain('id="one"');
    expect(html).toContain('"one":[{"id":"tomas","t":"Tomas"},{"id":"mara","t":"Mara"},{"id":"iris","t":"Iris"}]');
    // A story without it: nothing to pick.
    const linked = (await build(SCRIPT.replace('@standalone\n', ''))).project;
    expect(buildPlayableHtml(processProject(linked), '/* ink */')).toContain('"one":[]');
  });
});
