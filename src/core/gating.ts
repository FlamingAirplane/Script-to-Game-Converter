import type { GatedChoiceInfo } from './inkgen';
import { itemVar, type Condition, type Effect, type StoryProject } from './isr';

// Gated choices: choices that need an item or a value. Playtest uses these to show the ones the reader
// can't take yet, and what each one needs.

/** Whether a condition holds, given a way to read Ink variables (items are `has_<item>`). */
export function conditionHolds(c: Condition, read: (name: string) => unknown): boolean {
  switch (c.type) {
    case 'has_item':
      return read(itemVar(c.itemId)) === true;
    case 'seen':
      // Played as the variable seen_<passage> (seen.ts); readers get conditions after that, so this is a fallback.
      return read(`seen_${c.passageId}`) === true;
    case 'not':
      return !conditionHolds(c.condition, read);
    case 'and':
      return c.conditions.every((x) => conditionHolds(x, read));
    case 'or':
      return c.conditions.some((x) => conditionHolds(x, read));
    case 'compare': {
      const v = read(c.variableId) as never;
      const w = c.value as never;
      switch (c.op) {
        case '==':
          return v === w;
        case '!=':
          return v !== w;
        case '<':
          return v < w;
        case '<=':
          return v <= w;
        case '>':
          return v > w;
        case '>=':
          return v >= w;
      }
    }
  }
  return false;
}

/** A passage's title, for words about it ("seen"). */
function passageTitle(project: StoryProject, id: string): string {
  return project.passages.find((p) => p.id === id)?.title ?? id;
}

/** How a value is named in words: its stat label ("Charm") when it has one, else its id. */
function valueName(project: StoryProject, id: string): string {
  return project.variables.find((v) => v.id === id)?.stat ?? id;
}

const VALUE_WORDS = (v: unknown) => (typeof v === 'string' ? `"${v}"` : v === true ? 'yes' : v === false ? 'no' : String(v));
/** A comparison as a clause: "Charm is at least 30". */
const IS_WORDS: Record<string, string> = { '==': 'is', '!=': 'is not', '<': 'is below', '<=': 'is at most', '>': 'is above', '>=': 'is at least' };
/** The opposite comparison, so "not (Charm is at least 30)" reads "Charm is below 30". */
const OPPOSITE: Record<string, string> = { '==': '!=', '!=': '==', '<': '>=', '<=': '>', '>': '<=', '>=': '<' };

/** How an item is named in words: its name, or for a clue (@learn) what was learned, in quotes. */
function itemWords(project: StoryProject, id: string): { name: string; clue: boolean } {
  const it = project.items.find((i) => i.id === id);
  return it?.clue ? { name: `“${it.displayName}”`, clue: true } : { name: it?.displayName ?? id, clue: false };
}

/** A condition in plain words, e.g. "Archive Key", "no Lamp", "trust at least 2", "knowing “The vault is open”". */
export function describeCondition(c: Condition, project: StoryProject): string {
  const item = (id: string) => (itemWords(project, id).clue ? `knowing ${itemWords(project, id).name}` : itemWords(project, id).name);
  const value = (v: unknown) => (typeof v === 'string' ? `"${v}"` : v === true ? 'yes' : v === false ? 'no' : String(v));
  const part = (x: Condition) => (x.type === 'and' || x.type === 'or' ? `(${describeCondition(x, project)})` : describeCondition(x, project));
  switch (c.type) {
    case 'has_item':
      return item(c.itemId);
    case 'seen':
      return `having been to “${passageTitle(project, c.passageId)}”`;
    case 'not':
      if (c.condition.type === 'has_item' && itemWords(project, c.condition.itemId).clue) return `not knowing ${itemWords(project, c.condition.itemId).name}`;
      return c.condition.type === 'has_item' ? `no ${item(c.condition.itemId)}` : `not ${part(c.condition)}`;
    case 'and':
      return c.conditions.map(part).join(' and ');
    case 'or':
      return c.conditions.map(part).join(' or ');
    case 'compare': {
      const words: Record<string, string> = { '==': 'is', '!=': 'is not', '<': 'below', '<=': 'at most', '>': 'above', '>=': 'at least' };
      return `${valueName(project, c.variableId)} ${words[c.op]} ${value(c.value)}`;
    }
  }
}

/**
 * What a locked choice needs, to follow the word "Needs": "Archive Key", "trust at least 2", and for a choice
 * that's only there while the player lacks something, "to be without Archive Key" (never "Needs no Archive Key").
 */
export function describeNeed(c: Condition, project: StoryProject): string {
  if (c.type === 'not' && c.condition.type === 'has_item' && !itemWords(project, c.condition.itemId).clue) {
    const id = c.condition.itemId;
    return `to be without ${project.items.find((i) => i.id === id)?.displayName ?? id}`;
  }
  return describeCondition(c, project);
}

/** A condition as a clause for writers: "the player has Archive Key", "trust is at least 2". */
export function conditionInWords(c: Condition, project: StoryProject): string {
  const item = (id: string) => project.items.find((i) => i.id === id)?.displayName ?? id;
  const part = (x: Condition) => (x.type === 'and' || x.type === 'or' ? `(${conditionInWords(x, project)})` : conditionInWords(x, project));
  switch (c.type) {
    case 'seen':
      return `the player has been to “${passageTitle(project, c.passageId)}”`;
    case 'has_item':
      return itemWords(project, c.itemId).clue ? `the player knows ${itemWords(project, c.itemId).name}` : `the player has ${item(c.itemId)}`;
    case 'not':
      if (c.condition.type === 'has_item' && itemWords(project, c.condition.itemId).clue) return `the player doesn’t know ${itemWords(project, c.condition.itemId).name}`;
      if (c.condition.type === 'compare') return conditionInWords({ ...c.condition, op: OPPOSITE[c.condition.op] as typeof c.condition.op }, project);
      if (c.condition.type === 'seen') return `the player hasn’t been to “${passageTitle(project, c.condition.passageId)}”`;
      return c.condition.type === 'has_item' ? `the player doesn’t have ${item(c.condition.itemId)}` : `not ${part(c.condition)}`;
    case 'and':
      return c.conditions.map(part).join(' and ');
    case 'or':
      return c.conditions.map(part).join(' or ');
    case 'compare':
      return `${valueName(project, c.variableId)} ${IS_WORDS[c.op]} ${VALUE_WORDS(c.value)}`;
  }
}

/** An effect in plain words: "the player gets Archive Key", "the player loses Archive Key", "trust goes up by 1". */
export function effectInWords(e: Effect, project: StoryProject): string {
  const item = (id: string) => project.items.find((i) => i.id === id)?.displayName ?? id;
  switch (e.type) {
    case 'give_item':
      return itemWords(project, e.itemId).clue ? `the player learns ${itemWords(project, e.itemId).name}` : `the player gets ${item(e.itemId)}`;
    case 'take_item':
      return itemWords(project, e.itemId).clue ? `the player forgets ${itemWords(project, e.itemId).name}` : `the player loses ${item(e.itemId)}`;
    case 'set_var':
      return `${valueName(project, e.variableId)} becomes ${typeof e.value === 'string' ? `"${e.value}"` : e.value === true ? 'yes' : e.value === false ? 'no' : e.value}`;
    case 'add_var':
      return `${valueName(project, e.variableId)} goes ${e.amount < 0 ? 'down' : 'up'} by ${Math.abs(e.amount)}`;
  }
}

export interface LockedChoice {
  text: string;
  choiceId: string;
  /** The conditions that don't hold, in plain words. */
  needs: string[];
}

/** A choice the story is offering: its words and, when the Ink has ids, its id. */
export type OfferedChoice = string | { text: string; id?: string | null };

/**
 * The choices with conditions (from generateInk's ReaderInfo) that the reader can't take right now because a
 * condition fails. `offered` is what the story is offering, so nothing is listed twice: a choice is matched by its id
 * when the Ink has ids, else by its words.
 */
export function lockedChoices(gated: GatedChoiceInfo[], passageId: string, read: (name: string) => unknown, offered: OfferedChoice[]): LockedChoice[] {
  const texts = offered.map((o) => (typeof o === 'string' ? o : o.text));
  const ids = new Set(offered.flatMap((o) => (typeof o === 'string' || !o.id ? [] : [o.id])));
  const isOffered = (g: GatedChoiceInfo) => ids.has(g.choiceId) || texts.includes(g.text);
  const here = gated.filter((g) => g.passage === passageId);
  // While a forced choice applies, it's the only way on: nothing else is shown, not even as locked.
  if (here.some((g) => g.forced && isOffered(g))) return [];
  const out: LockedChoice[] = [];
  for (const g of here) {
    if (isOffered(g)) continue;
    const failing = g.requirements.filter((r) => !conditionHolds(r.condition, read));
    if (failing.length) out.push({ text: g.text, choiceId: g.choiceId, needs: failing.map((r) => r.words) });
  }
  return out;
}
