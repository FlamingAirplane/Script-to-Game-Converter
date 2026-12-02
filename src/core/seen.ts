import type { Condition, Effect, Passage, StoryProject, Variable } from './isr';

// "seen bartender": the player has been through that passage before, so a conversation can greet them differently the
// second time ("Back again?"), or offer what only makes sense once they've met.
//
// Ink can count visits, but a game's own condition checks (Unity, Unreal, the playable page, Twine, Ren'Py) read
// variables, not visit counts. So the story as players get it (withSeen, applied in forPlayers) has a true/false
// variable per passage that is tested this way, `seen_<passage>`, set when the player leaves that passage: as each of
// its choices is picked, or at its end when it has none. Inside the passage itself it is still false the first time
// through, which is what a greeting wants. The Ink marks the variable "// seen: <passage>", and the Ink importer reads
// it back as `seen`.

/** The comment after a generated seen variable in Ink: "// seen: bartender". */
export const SEEN_NOTE = 'seen:';

/** Calls f on every condition in a tree, depth first. */
export function walkConditions(c: Condition, f: (c: Condition) => void) {
  f(c);
  if (c.type === 'not') walkConditions(c.condition, f);
  else if (c.type === 'and' || c.type === 'or') c.conditions.forEach((x) => walkConditions(x, f));
}

/** A condition tree with each node replaced by what f returns for it (children first). */
export function mapConditions(c: Condition, f: (c: Condition) => Condition): Condition {
  if (c.type === 'not') return f({ type: 'not', condition: mapConditions(c.condition, f) });
  if (c.type === 'and' || c.type === 'or') return f({ type: c.type, conditions: c.conditions.map((x) => mapConditions(x, f)) });
  return f(c);
}

/** Every condition in the story: its choices', its conversations' and its conditional lines'. */
function allConditions(project: StoryProject): Condition[] {
  return [
    ...project.passages.flatMap((p) => [...p.choices.flatMap((c) => c.conditions), ...p.content.flatMap((b) => ('when' in b && b.when ? b.when : []))]),
    ...(project.conversations ?? []).flatMap((c) => c.opens),
  ];
}

/** The passages some condition asks whether the player has seen, in story order. */
export function seenPassages(project: StoryProject): string[] {
  const ids = new Set<string>();
  for (const c of allConditions(project)) walkConditions(c, (x) => x.type === 'seen' && ids.add(x.passageId));
  return project.passages.filter((p) => ids.has(p.id)).map((p) => p.id);
}

/** The variable a passage's "seen" is played with: seen_<passage>, or seen_<passage>_2… if the story already has that name. */
export function seenVariables(project: StoryProject): Map<string, string> {
  const taken = new Set([...project.variables.map((v) => v.id), ...project.items.map((i) => `has_${i.id}`), ...project.passages.map((p) => p.id)]);
  const out = new Map<string, string>();
  for (const id of seenPassages(project)) {
    let name = `seen_${id}`;
    for (let n = 2; taken.has(name); n++) name = `seen_${id}_${n}`;
    taken.add(name);
    out.set(id, name);
  }
  return out;
}

/**
 * The story with every `seen` condition played as a variable (see above). Unchanged when nothing asks. A `seen` of a
 * passage that doesn't exist stays as it is, for the analyzer to report.
 */
export function withSeen(project: StoryProject): StoryProject {
  const vars = seenVariables(project);
  if (!vars.size) return project;
  const passageOf = new Map([...vars].map(([p, v]) => [v, p]));
  const cond = (c: Condition): Condition => mapConditions(c, (x) => (x.type === 'seen' && vars.has(x.passageId) ? { type: 'compare', variableId: vars.get(x.passageId)!, op: '==', value: true } : x));
  const mark = (id: string): Effect => ({ type: 'set_var', variableId: vars.get(id)!, value: true });
  const passages = project.passages.map((p): Passage => {
    const marks = vars.has(p.id);
    const content = p.content.map((b) => ('when' in b && b.when ? { ...b, when: b.when.map(cond) } : b));
    const choices = p.choices.map((c) => ({ ...c, conditions: c.conditions.map(cond), effects: marks ? [...c.effects, mark(p.id)] : c.effects }));
    // No choices: the passage is left at its end.
    if (marks && !p.choices.some((c) => c.review === 'approved')) content.push({ type: 'effect', effect: mark(p.id), origin: 'generated', review: 'approved' });
    return { ...p, content, choices };
  });
  const variables: Variable[] = [...project.variables, ...[...vars].map(([, id]): Variable => ({ id, type: 'bool', initial: false, origin: 'generated', seen: passageOf.get(id)! }))];
  return {
    ...project,
    variables,
    passages,
    ...(project.conversations ? { conversations: project.conversations.map((c) => ({ ...c, opens: c.opens.map(cond) })) } : {}),
  };
}
