import { LEAVE } from '../conversations';
import { tagsToFountain } from '../emphasis';
import { fileBase, isActive, type Condition, type ContentBlock, type Effect, type Passage, type StoryProject } from '../isr';
import { log } from '../log';

// The story as a screenplay again: a Fountain file the writer can open in Final Draft, Highland, Fade In, WriterSolo
// or Beat, with every change they made in Pen to Ink. Scenes, narration, characters, dialogue, parentheticals and
// transitions are written as Fountain; what a script alone can't say (choices, items, values, conditions,
// conversations, acts) as the short notes Pen to Ink reads (@passage, + [Choice] -> scene, @give…, see
// docs/STRUCTURED_MARKERS.md). Imported again with "As I wrote it", it gives back the same story: the round trip is
// tested in tests/fountain-script.test.ts.
//
// What a script can't hold stays in the project only: pictures, voices and recordings, portraits, map positions, and
// suggestions still waiting for the writer's OK.

export function scriptFileName(project: StoryProject): string {
  return `${fileBase(project)}.fountain`;
}

const quote = (s: string) => `"${s.replace(/"/g, "'")}"`;

/** A value as the notes write it: true, 12, or "words". */
function value(v: boolean | number | string): string {
  return typeof v === 'string' ? quote(v) : String(v);
}

/** One condition in the notes' words, for inside {…}. Only "and" / "or" of simple parts can be written (no brackets). */
function condition(c: Condition, clue: (id: string) => boolean): string {
  switch (c.type) {
    case 'has_item':
      return `${clue(c.itemId) ? 'knows' : 'has'} ${c.itemId}`;
    case 'seen':
      return `seen ${c.passageId}`;
    case 'compare':
      return `${c.variableId} ${c.op} ${value(c.value)}`;
    case 'and':
      return c.conditions.map((x) => condition(x, clue)).join(' and ');
    case 'or':
      return c.conditions.map((x) => condition(x, clue)).join(' or ');
    case 'not': {
      const x = c.condition;
      if (x.type === 'not') return condition(x.condition, clue);
      // No brackets in the notes: "not (a and b)" is "not a or not b", and the other way round.
      if (x.type === 'and') return x.conditions.map((y) => condition({ type: 'not', condition: y }, clue)).join(' or ');
      if (x.type === 'or') return x.conditions.map((y) => condition({ type: 'not', condition: y }, clue)).join(' and ');
      return `not ${condition(x, clue)}`;
    }
  }
}

/** Conditions that must all hold, as {…} {…}: an "and" splits into one pair of braces per part. */
function braces(cs: Condition[], clue: (id: string) => boolean): string {
  return cs
    .flatMap((c) => (c.type === 'and' ? c.conditions : [c]))
    .map((c) => `{${condition(c, clue)}}`)
    .join(' ');
}

function effect(e: Effect, clue: (id: string) => boolean): string {
  switch (e.type) {
    case 'give_item':
      return clue(e.itemId) ? `@learn ${e.itemId}` : `@give ${e.itemId}`;
    case 'take_item':
      return `@take ${e.itemId}`;
    case 'set_var':
      return `@set ${e.variableId} = ${value(e.value)}`;
    case 'add_var':
      return `@add ${e.variableId} ${e.amount}`;
  }
}

const SCENE_LIKE = /^(INT|EXT|EST|INT\.?\/EXT|I\/E)[ .]/i;
const TRANSITION_LIKE = /^[A-Z\s]+TO:$/;

/**
 * A line of narration, safe from being read as something else: a line in capitals would be a character's name, one
 * starting with INT. a scene heading, one with @, *, + or -> a note or a choice. Those get Fountain's "!" (this is
 * narration). Everything else is written as it is.
 */
function actionLine(line: string): string {
  const t = line.trim();
  if (!t) return line;
  const capitals = /[A-Za-z]/.test(t) && t === t.toUpperCase();
  const special = /^(@|!|>|\.|=|~|#|\[\[|\*|\+|-\s*\[|->|\/\*)/.test(t);
  return capitals || special || SCENE_LIKE.test(t) || TRANSITION_LIKE.test(t) ? `!${line}` : line;
}

/**
 * One piece of the script, before it's written in a format: Fountain (buildFountainScript) or Final Draft
 * (buildFdxScript, in fdxScript.ts) render the same parts, so both say the same thing.
 */
export type ScriptPart =
  | { kind: 'title'; title: string; author?: string }
  /** A line of Pen to Ink's notes (@passage, a choice, @give…), written as it is. */
  | { kind: 'note-line'; text: string }
  | { kind: 'heading'; text: string }
  /** Narration, with emphasis tags (see emphasis.ts). */
  | { kind: 'action'; text: string }
  | { kind: 'dialogue'; name: string; extension?: string; parenthetical?: string; text: string }
  | { kind: 'transition'; text: string }
  /** A writer's note: [[…]] in Fountain. */
  | { kind: 'comment'; text: string }
  /** A blank line between groups (Fountain only). */
  | { kind: 'gap' };

/** Writes the story as a Fountain screenplay with Pen to Ink's notes. */
export function buildFountainScript(project: StoryProject): string {
  const out: string[] = [];
  const line = (s = '') => out.push(s);
  const gap = () => {
    if (out.length && out[out.length - 1] !== '') line();
  };
  for (const part of scriptParts(project))
    switch (part.kind) {
      case 'title':
        line(`Title: ${part.title}`);
        if (part.author) line(`Author: ${part.author}`);
        line();
        break;
      case 'note-line':
        line(part.text);
        break;
      case 'gap':
        gap();
        break;
      case 'heading':
        line(`.${part.text}`);
        break;
      case 'action':
        gap();
        for (const l of tagsToFountain(part.text).split(/\n+/)) line(actionLine(l));
        line();
        break;
      case 'dialogue': {
        gap();
        const cue = `${part.name}${part.extension ? ` (${part.extension})` : ''}`;
        // A name not in capitals is marked with "@" so it's still read as a character.
        line(part.name === part.name.toUpperCase() ? cue : `@${cue}`);
        if (part.parenthetical) line(`(${part.parenthetical})`);
        for (const l of tagsToFountain(part.text).split(/\n+/)) line(l);
        line();
        break;
      }
      case 'transition':
        gap();
        line(`> ${part.text}`);
        line();
        break;
      case 'comment':
        gap();
        line(`[[${part.text}]]`);
        line();
        break;
    }
  const text = out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  log('export').info('Built the script', { format: 'fountain', lines: text.split('\n').length });
  return text;
}

/** The story as script parts, in order (see ScriptPart). */
export function scriptParts(project: StoryProject): ScriptPart[] {
  const items = new Map(project.items.map((i) => [i.id, i]));
  const clue = (id: string) => !!items.get(id)?.clue;
  const names = new Map(project.characters.map((c) => [c.id, c.displayName]));
  const acts = new Map((project.acts ?? []).map((a) => [a.id, a]));
  const conversations = new Map((project.conversations ?? []).map((c) => [c.id, c]));
  const parts: ScriptPart[] = [];
  const line = (text: string) => parts.push({ kind: 'note-line', text });
  const gap = () => {
    if (parts.length && parts[parts.length - 1].kind !== 'gap') parts.push({ kind: 'gap' });
  };

  parts.push({ kind: 'title', title: project.project.title || 'Untitled story', ...(project.project.author ? { author: project.project.author } : {}) });

  if (project.standaloneConversations && project.conversations?.length) line('@standalone');
  // What the story keeps track of, before the first scene.
  for (const v of project.variables) {
    if (v.seen) continue; // made from "seen" conditions; never written
    if (v.stat && v.type === 'int') line(`@stat ${v.id} ${quote(v.stat)} = ${v.initial}`);
    else line(`@var ${v.id} = ${value(v.initial)}`);
  }
  // Items, and clues the story mentions before (or without) learning them: declared, so their names come back.
  for (const it of project.items) line(`@item ${it.id} ${quote(it.displayName)}${it.consumable ? ' consumable' : ''}`);

  // Scenes in story order, except that a conversation's own first scene comes first among its scenes.
  const order: Passage[] = [];
  const placed = new Set<string>();
  const byId = new Map(project.passages.map((p) => [p.id, p]));
  for (const p of project.passages) {
    if (placed.has(p.id)) continue;
    const startOf = p.conversation && conversations.has(p.conversation) ? byId.get(p.conversation) : undefined;
    if (startOf && !placed.has(startOf.id)) {
      order.push(startOf);
      placed.add(startOf.id);
    }
    if (!placed.has(p.id)) {
      order.push(p);
      placed.add(p.id);
    }
  }
  const startDefault = order[0]?.conversation ? LEAVE : order[0]?.id;
  if (order.length && project.project.startPassage !== startDefault) line(`@start ${project.project.startPassage}`);

  let act: string | undefined;
  let conversation: string | undefined;
  order.forEach((p, i) => {
    gap();
    if ((p.act ?? undefined) !== act) {
      act = p.act;
      line(act ? `@act ${act} ${acts.get(act)?.title ?? ''}`.trimEnd() : '@act');
    }
    const startsConversation = !!p.conversation && p.id === p.conversation && conversations.has(p.conversation);
    if (startsConversation) {
      const c = conversations.get(p.conversation!)!;
      conversation = c.id;
      line(`@conversation ${c.id} ${p.title}`);
      if (c.opens.length) line(`@opens ${braces(c.opens, clue)}`);
    } else {
      if (conversation && p.conversation !== conversation) {
        line('@conversation');
        conversation = undefined;
      }
      line(`@passage ${p.id} ${p.title}`);
    }
    if (p.sceneHeading) parts.push({ kind: 'heading', text: p.sceneHeading });
    if (p.cutscene) line('@cutscene');
    gap();
    writeContent(p.content);
    writeFlow(p, order[i + 1]);
  });

  function writeContent(content: ContentBlock[]) {
    let open: string | undefined; // the conditions of the @if the lines are in
    let opened = 0;
    let previous: Condition[] = [];
    const close = () => {
      for (; opened > 0; opened--) line('@endif');
      open = undefined;
    };
    for (const b of content) {
      if (b.type === 'effect' && b.review !== undefined && !isActive(b.review)) continue; // a suggestion not yet approved
      const when = 'when' in b && b.when?.length ? b.when : [];
      const key = JSON.stringify(when);
      if (key !== (open ?? '[]')) {
        // "@else": the lines that show when the ones just before don't (the way the script said it).
        const otherwise = previous.length && when.length === 1 && when[0].type === 'not' && JSON.stringify(when[0].condition) === JSON.stringify(previous.length === 1 ? previous[0] : { type: 'and', conditions: previous });
        if (otherwise && opened === 1) {
          gap();
          line('@else');
          open = key;
        } else {
          close();
          if (when.length) {
            gap();
            for (const w of when) {
              // A "not" of several conditions has no words of its own: the "@else" of an @if that shows nothing.
              if (w.type === 'not' && (w.condition.type === 'and' || w.condition.type === 'or')) {
                line(`@if ${w.condition.type === 'and' ? braces(w.condition.conditions, clue) : `{${condition(w.condition, clue)}}`}`);
                line('@else');
              } else line(`@if ${braces([w], clue)}`);
              opened++;
            }
            open = key;
          }
        }
        previous = when.every((w) => w.type !== 'not' || (w.condition.type !== 'and' && w.condition.type !== 'or')) ? when : [];
      }
      writeBlock(b);
    }
    close();
  }

  function writeBlock(b: ContentBlock) {
    switch (b.type) {
      case 'action':
        parts.push({ kind: 'action', text: b.text.replace(/\n{2,}/g, '\n') });
        return;
      case 'dialogue':
        parts.push({
          kind: 'dialogue',
          name: names.get(b.speakerId) ?? b.speakerId,
          ...(b.extension ? { extension: b.extension } : {}),
          ...(b.parenthetical ? { parenthetical: b.parenthetical.replace(/^\(|\)$/g, '') } : {}),
          text: (b.text || '…').replace(/\n{2,}/g, '\n'),
        });
        return;
      case 'transition':
        parts.push({ kind: 'transition', text: b.text.trim() });
        return;
      case 'note':
      case 'unsupported':
        parts.push({ kind: 'comment', text: b.text.replace(/\s*\n\s*/g, ' ').replace(/\]\]/g, '] ]') });
        return;
      case 'effect':
        line(effect(b.effect, clue));
        return;
      case 'pause':
        gap();
        line('@pause');
        return;
      case 'exit':
        line(`@exit ${b.name}${b.note ? ` ${b.note}` : ''}`);
        return;
      case 'cue':
        line(`@cue ${b.name}${b.value ? ` ${b.value}` : ''}`);
        return;
    }
  }

  /** The scene's choices, and where it goes after them; nothing where the script would go there anyway. */
  function writeFlow(p: Passage, next: Passage | undefined) {
    const choices = p.choices.filter((c) => isActive(c.review));
    if (choices.length) {
      gap();
      for (const c of choices) {
        const conds = c.conditions.length ? `${braces(c.conditions, clue)} ` : '';
        const to = c.target ? ` -> ${c.target === LEAVE ? 'LEAVE' : c.target}` : '';
        const effects = c.effects.map((e) => ` ${effect(e, clue)}`).join('');
        line(`${c.once ? '*' : '+'} ${conds}[${c.text.replace(/[[\]]/g, (x) => (x === '[' ? '(' : ')'))}]${to}${effects}${c.forced ? ' @forced' : ''}`);
      }
      if (p.divert && p.divert !== 'END') line(`-> ${p.divert}`);
      if (p.isEnding || p.divert === 'END') line('@end');
      return;
    }
    // What a script with nothing written here would do (see the builder's "linear flow").
    const implied = next && (next.conversation ?? '') === (p.conversation ?? '') ? next.id : p.conversation || next?.conversation ? LEAVE : next ? next.id : 'END';
    const actual = p.isEnding || p.divert === 'END' ? 'END' : p.divert;
    if (!actual || actual === implied) return;
    gap();
    line(actual === 'END' ? '@end' : `-> ${actual}`);
  }

  return parts;
}
