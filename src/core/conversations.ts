import { actTitleFromId } from './acts';
import type { Choice, Condition, Conversation, Passage, StoryProject } from './isr';

// Conversations: a story made of chunks instead of one line. Each conversation is a group of passages the player can
// start from "the world" (in a game, by walking up to someone) whenever its `opens` conditions hold. What connects
// them is what the player picks up on the way: items, values, and what they learn. A conversation ends with LEAVE,
// which goes back to the world; "-> END" still ends the whole story (the finale).
//
// Written in a script as
//   @conversation bartender The Bartender   starts a conversation, and its first passage (the id is both)
//   @opens {has card}                        the conversation is open only while this holds
//   -> LEAVE                                 back to the world (a choice can lead there too)
//   @conversation                            the passages after it are in no conversation
//
// The world itself is never stored: withWorld() derives it, as one more passage, wherever the story is played or
// checked (the Ink, the exports, the story map, the playthroughs). Its choices are the conversations, offered while they
// are open; when none is, the story ends. Everything that reads passages and choices then handles conversations
// without knowing about them. In Ink the world is a knot whose first line carries #world and whose choices carry
// #conversation:<id>, so a game can show its own world instead (see inkgen.ts).

/** The target that leaves a conversation, back to the world. */
export const LEAVE = 'LEAVE';
/** The world's title, and the line it shows above the conversations. */
export const WORLD_TITLE = 'The World';
export const WORLD_LINE = 'Where to next?';

/** The story's conversations, in order: the ones it lists, then any a passage names that it doesn't (titled from their id). */
export function conversationsOf(project: Pick<StoryProject, 'conversations' | 'passages'>): Conversation[] {
  const out = [...(project.conversations ?? [])];
  const known = new Set(out.map((c) => c.id));
  for (const p of project.passages)
    if (p.conversation && !known.has(p.conversation)) {
      known.add(p.conversation);
      out.push({ id: p.conversation, title: actTitleFromId(p.conversation), opens: [] });
    }
  return out;
}

/** The conversation a passage is in, or undefined. */
export function conversationOf(project: Pick<StoryProject, 'conversations' | 'passages'>, passage: Pick<Passage, 'conversation'>): Conversation | undefined {
  return passage.conversation ? conversationsOf(project).find((c) => c.id === passage.conversation) : undefined;
}

/** Whether the story has a world: it has conversations, or something leaves to it. */
export function usesWorld(project: Pick<StoryProject, 'conversations' | 'passages' | 'project'>): boolean {
  if (conversationsOf(project).length) return true;
  if (project.project.startPassage === LEAVE) return true;
  return project.passages.some((p) => p.divert === LEAVE || p.choices.some((c) => c.target === LEAVE));
}

/** The world passage's id: "world", or "world_2"… when the story has a passage of that name. */
export function worldId(project: Pick<StoryProject, 'passages'>): string {
  const taken = new Set(project.passages.map((p) => p.id));
  let id = 'world';
  for (let n = 2; taken.has(id); n++) id = `world_${n}`;
  return id;
}

/** The world's choice for a conversation: its id, so readers and the Ink agree on it. */
export function worldChoiceId(world: string, conversation: string): string {
  return `${world}_${conversation}`;
}

/** Conversations that can be started: their first passage exists. */
function startable(project: Pick<StoryProject, 'conversations' | 'passages'>): Conversation[] {
  const ids = new Set(project.passages.map((p) => p.id));
  return conversationsOf(project).filter((c) => ids.has(c.id));
}

/**
 * The story with its world added as a passage and every LEAVE pointing at it: what players get and the checks look at.
 * Unchanged for a story without conversations.
 */
export function withWorld(project: StoryProject): StoryProject {
  if (!usesWorld(project) || project.passages.some((p) => p.hub)) return project;
  const world = worldId(project);
  const to = (t: string) => (t === LEAVE ? world : t);
  const choices: Choice[] = startable(project).map((c) => ({
    id: worldChoiceId(world, c.id),
    text: c.title,
    target: c.id,
    conditions: c.opens,
    effects: [],
    once: false,
    origin: 'generated',
    review: 'approved',
  }));
  const hub: Passage = {
    id: world,
    title: WORLD_TITLE,
    content: [{ type: 'action', text: WORLD_LINE, origin: 'generated' }],
    choices,
    // When no conversation is open, the story is over. (Only reachable when every conversation has a condition.)
    ...(choices.every((c) => c.conditions.length) ? { divert: 'END' } : {}),
    isEnding: false,
    origin: 'generated',
    review: 'approved',
    hub: true,
  };
  const passages = project.passages.map((p) =>
    p.divert === LEAVE || p.choices.some((c) => c.target === LEAVE)
      ? { ...p, ...(p.divert ? { divert: to(p.divert) } : {}), choices: p.choices.map((c) => (c.target === LEAVE ? { ...c, target: world } : c)) }
      : p,
  );
  return { ...project, project: { ...project.project, startPassage: to(project.project.startPassage) }, passages: [...passages, hub] };
}

/** The passages in each conversation, in story order, with the passages in none (if any) first under `null`. */
export function passagesByConversation<P extends Pick<Passage, 'conversation'>>(
  project: Pick<StoryProject, 'conversations' | 'passages'>,
  passages: P[],
): { conversation: Conversation | null; passages: P[] }[] {
  const all = conversationsOf(project);
  const ids = new Set(all.map((c) => c.id));
  const groups: { conversation: Conversation | null; passages: P[] }[] = [];
  const none = passages.filter((p) => !p.conversation || !ids.has(p.conversation));
  if (none.length) groups.push({ conversation: null, passages: none });
  for (const c of all) groups.push({ conversation: c, passages: passages.filter((p) => p.conversation === c.id) });
  return groups;
}

// Editing conversations (Review). Each changes the project in place, like the other editing operations (see
// ui/projectOps.ts). A conversation's id is its first passage's id, so a conversation is always made from a passage.

/** Makes the passage the start of a new conversation with this title (the conversation takes the passage's id). */
export function startConversation(project: StoryProject, passageId: string, title: string) {
  const p = project.passages.find((x) => x.id === passageId);
  if (!p) return;
  const all = conversationsOf(project).filter((c) => c.id !== passageId);
  project.conversations = [...all, { id: passageId, title: title.replace(/\s+/g, ' ').trim() || p.title, opens: [] }];
  p.conversation = passageId;
}

/** Puts a passage in a conversation (undefined: in none). */
export function setPassageConversation(project: StoryProject, passageId: string, conversationId: string | undefined) {
  const p = project.passages.find((x) => x.id === passageId);
  if (!p) return;
  if (!conversationId) delete p.conversation;
  else {
    if (!project.conversations?.some((c) => c.id === conversationId)) project.conversations = conversationsOf(project);
    p.conversation = conversationId;
  }
}

/** Gives a conversation a new title (its id stays, so the game's references to it keep working). */
export function renameConversation(project: StoryProject, conversationId: string, title: string) {
  project.conversations = conversationsOf(project).map((c) => (c.id === conversationId ? { ...c, title } : c));
}

/** Changes what a conversation needs to be open. */
export function setOpens(project: StoryProject, conversationId: string, opens: Condition[]) {
  project.conversations = conversationsOf(project).map((c) => (c.id === conversationId ? { ...c, opens } : c));
}

/** Removes a conversation: its passages are in none (and LEAVE still goes to the world, if any is left). */
export function removeConversation(project: StoryProject, conversationId: string) {
  for (const p of project.passages) if (p.conversation === conversationId) delete p.conversation;
  const left = conversationsOf(project).filter((c) => c.id !== conversationId);
  if (left.length) project.conversations = left;
  else delete project.conversations;
}

/** How a target reads for writers: "back to the world" for LEAVE, "the end" for END, else the passage's title. */
export function targetTitle(project: Pick<StoryProject, 'passages'>, target: string): string {
  if (target === LEAVE) return 'back to the world';
  if (target === 'END') return 'the end';
  return project.passages.find((p) => p.id === target)?.title ?? target;
}

// The conversation map: what connects the conversations, and which ones can ever open.
//
// Each conversation gives things (items, clues, values its passages set) and its `opens` needs things. Starting from
// what the story starts with plus what the passages outside conversations give (an opening, say), the conversations
// that are open are worked out round by round: every round, what the open ones give can open more. The check is
// generous on purpose (anything a conversation can give counts as given, whichever choice gives it), so what it says
// can never open truly can't, in any order of play.

/** One thing that links conversations: an item (or clue), or a variable. */
export interface Link {
  /** An item or clue, a variable, or a passage the player has to have been through (`seen`). */
  kind: 'item' | 'variable' | 'passage';
  id: string;
}

export interface ConversationNode {
  id: string;
  title: string;
  /** The round it first opens in (0: open from the start), or null when it never can. */
  round: number | null;
  /** What its passages give or set. */
  gives: Link[];
  /** What its `opens` reads. */
  needs: Link[];
  /** Whether a passage in it ends the story. */
  ends: boolean;
  /** For one that never opens: the conditions of its `opens` that can never hold. */
  blockedBy: Condition[];
}

export interface ConversationEdge {
  /** A conversation id, or '' for the passages outside conversations (the opening). */
  from: string;
  to: string;
  link: Link;
}

export interface ConversationMap {
  nodes: ConversationNode[];
  edges: ConversationEdge[];
  /** What the passages outside conversations give, for the opening's node (empty: no such node). */
  opening: Link[];
}

const key = (l: Link) => `${l.kind}:${l.id}`;

function conditionLinks(c: Condition, out: Link[] = []): Link[] {
  if (c.type === 'has_item') out.push({ kind: 'item', id: c.itemId });
  else if (c.type === 'compare') out.push({ kind: 'variable', id: c.variableId });
  else if (c.type === 'seen') out.push({ kind: 'passage', id: c.passageId });
  else if (c.type === 'not') conditionLinks(c.condition, out);
  else c.conditions.forEach((x) => conditionLinks(x, out));
  return out;
}

function unique(links: Link[]): Link[] {
  const seen = new Set<string>();
  return links.filter((l) => !seen.has(key(l)) && seen.add(key(l)));
}

/** The approved effects of some passages: their content and their choices. */
function effectsOf(passages: Passage[]): import('./isr').Effect[] {
  return passages.flatMap((p) => [
    ...p.content.flatMap((b) => (b.type === 'effect' && (b.review ?? 'approved') === 'approved' ? [b.effect] : [])),
    ...p.choices.filter((c) => c.review === 'approved').flatMap((c) => c.effects),
  ]);
}

/** What a set of effects can make true: the items they give, and every value each variable can take. */
interface Possible {
  items: Set<string>;
  values: Map<string, Set<boolean | number | string>>;
  /** Variables something adds to: any number is possible. */
  open: Set<string>;
  /** Passages the player can have been through. */
  seen: Set<string>;
}

function addEffects(into: Possible, effects: import('./isr').Effect[]) {
  for (const e of effects) {
    if (e.type === 'give_item') into.items.add(e.itemId);
    else if (e.type === 'set_var') (into.values.get(e.variableId) ?? into.values.set(e.variableId, new Set()).get(e.variableId)!).add(e.value);
    else if (e.type === 'add_var') into.open.add(e.variableId);
  }
}

/** Whether a condition could be true in some state the possible effects reach. Taking items away is ignored: a "not has" can always hold. */
function couldHold(c: Condition, s: Possible): boolean {
  switch (c.type) {
    case 'has_item':
      return s.items.has(c.itemId);
    case 'seen':
      return s.seen.has(c.passageId);
    case 'not':
      return true; // what's taken away isn't followed, so a "not" can always hold
    case 'and':
      return c.conditions.every((x) => couldHold(x, s));
    case 'or':
      return c.conditions.some((x) => couldHold(x, s));
    case 'compare': {
      if (s.open.has(c.variableId)) return true;
      const vals = s.values.get(c.variableId);
      if (!vals) return true; // a variable nothing knows about: the analyzer reports it
      return [...vals].some((v) => compare(v, c.op, c.value));
    }
  }
}

function compare(a: boolean | number | string, op: string, b: boolean | number | string): boolean {
  switch (op) {
    case '==':
      return a === b;
    case '!=':
      return a !== b;
    case '<':
      return a < b;
    case '<=':
      return a <= b;
    case '>':
      return a > b;
    case '>=':
      return a >= b;
  }
  return false;
}

/** The conversations, what each gives and needs, the links between them, and the round each opens in. */
export function conversationMap(project: StoryProject): ConversationMap {
  const all = startable(project);
  const inConv = new Map(all.map((c) => [c.id, project.passages.filter((p) => p.conversation === c.id)]));
  const outside = project.passages.filter((p) => !p.conversation || !inConv.has(p.conversation));
  const gives = (effects: import('./isr').Effect[]): Link[] =>
    unique(effects.flatMap((e): Link[] => (e.type === 'give_item' ? [{ kind: 'item', id: e.itemId }] : e.type === 'take_item' ? [] : [{ kind: 'variable', id: e.variableId }])));
  const state: Possible = { items: new Set(), values: new Map(project.variables.map((v) => [v.id, new Set([v.initial])])), open: new Set(), seen: new Set(outside.map((p) => p.id)) };
  addEffects(state, effectsOf(outside));

  const round = new Map<string, number>();
  for (let r = 0; ; r++) {
    const opening = all.filter((c) => !round.has(c.id) && c.opens.every((x) => couldHold(x, state)));
    if (!opening.length) break;
    for (const c of opening) round.set(c.id, r);
    for (const c of opening) {
      addEffects(state, effectsOf(inConv.get(c.id)!));
      for (const p of inConv.get(c.id)!) state.seen.add(p.id);
    }
  }

  const nodes: ConversationNode[] = all.map((c) => ({
    id: c.id,
    title: c.title,
    round: round.get(c.id) ?? null,
    gives: [...gives(effectsOf(inConv.get(c.id)!)), ...inConv.get(c.id)!.map((p): Link => ({ kind: 'passage', id: p.id }))],
    needs: unique(c.opens.flatMap((x) => conditionLinks(x))),
    ends: inConv.get(c.id)!.some((p) => p.isEnding || p.divert === 'END' || p.choices.some((ch) => ch.review === 'approved' && ch.target === 'END')),
    blockedBy: round.has(c.id) ? [] : c.opens.filter((x) => !couldHold(x, state)),
  }));
  const opening = gives(effectsOf(outside));
  const edges: ConversationEdge[] = [];
  for (const to of nodes)
    for (const need of to.needs) {
      if (opening.some((l) => key(l) === key(need))) edges.push({ from: '', to: to.id, link: need });
      for (const from of nodes) if (from.id !== to.id && from.gives.some((l) => key(l) === key(need))) edges.push({ from: from.id, to: to.id, link: need });
    }
  return { nodes, edges, opening };
}
