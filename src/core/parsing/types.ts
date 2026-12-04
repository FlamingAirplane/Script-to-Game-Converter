import type { Diagnostic } from '../diagnostics';
import type { Condition, Effect, SourceFormat } from '../isr';

/** Explicit narrative markers recognised in every text format (see docs/STRUCTURED_MARKERS.md). */
export type Marker =
  | { type: 'passage'; id: string; title?: string }
  | { type: 'start'; id: string }
  | { type: 'end' }
  | { type: 'cutscene' }
  /** @standalone: each conversation stands on its own (StoryProject.standaloneConversations). */
  | { type: 'standalone' }
  /** The passages after it are in this act (no id: in no act). */
  | { type: 'act'; id?: string; title?: string }
  /** A conversation, starting with a passage of the same id (no id: the passages after it are in none). */
  | { type: 'conversation'; id?: string; title?: string; /** From Ink: its first knot follows, so it starts no passage itself. */ knotFollows?: true }
  /** The current conversation (or the one named) is open only while these hold. */
  | { type: 'opens'; conditions: Condition[]; conversation?: string; /** Read back from a world: the conversation's title. */ title?: string }
  /** Lines shown only while conditions hold: @if {…} … @else … @endif. */
  | { type: 'if'; conditions: Condition[] }
  | { type: 'else' }
  | { type: 'endif' }
  | { type: 'divert'; target: string }
  /** A Continue break: what follows waits for the reader. */
  | { type: 'pause' }
  /** An exit to the game: the dialogue stops until the game resumes it. */
  | { type: 'exit'; name: string; note?: string }
  /** A cue for the game (an Ink tag such as #music:calm). */
  | { type: 'cue'; name: string; value?: string }
  /** The passage's scene heading (Ink #scene tags, Twine scene lines). */
  | { type: 'heading'; text: string }
  | { type: 'item'; id: string; displayName?: string; consumable: boolean; clue?: true }
  /** The player learns something: a clue (an item kept in the Journal), given at this point. */
  | { type: 'learn'; id: string; text?: string }
  | { type: 'var'; id: string; value: boolean | number | string; /** A stat the player sees (@stat): its label. */ stat?: string }
  | { type: 'effect'; effect: Effect }
  | { type: 'choice'; text: string; target: string; conditions: Condition[]; effects: Effect[]; once: boolean; forced?: boolean; id?: string; /** Items its effects give that are clues (@learn). */ learns?: string[] };

export type ParsedBlock = { line: number; endLine?: number; ambiguity?: string; transformed?: boolean } & (
  | { kind: 'title'; key: string; value: string }
  | { kind: 'scene'; text: string; sceneNumber?: string; /** Written with Fountain's ".": a heading on purpose. */ forced?: boolean }
  | { kind: 'section'; text: string; depth: number; anchor?: string }
  | { kind: 'action'; text: string; id?: string }
  | { kind: 'dialogue'; character: string; extension?: string; parenthetical?: string; text: string; dual?: boolean; id?: string }
  | { kind: 'transition'; text: string; id?: string }
  | { kind: 'note'; text: string }
  | { kind: 'marker'; marker: Marker }
  | { kind: 'unsupported'; text: string; reason: string }
);

export interface ParsedDocument {
  format: SourceFormat;
  blocks: ParsedBlock[];
  diagnostics: Diagnostic[];
}

export interface Parser {
  format: SourceFormat;
  label: string;
  extensions: string[];
  /** 0..1 confidence that `text` is in this format (used when the extension is unknown). */
  sniff(text: string): number;
  parse(text: string, documentId: string): ParsedDocument;
}
