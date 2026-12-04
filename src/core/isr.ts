// Intermediate Story Representation (ISR) — the canonical, engine-independent story model.
// Versioned independently of the application (see SCHEMA_VERSION).

import type { AudioRef, VoiceSettings } from './audio';
import { fnv1a } from './hash';
import type { ImageRef } from './images';
import { RESERVED_TAG_NAMES } from './readerCore';
import type { SessionRef } from './session';

export const SCHEMA_VERSION = '1.0';

export type Provenance = 'source' | 'transformed' | 'generated' | 'user_authored';
export type ReviewStatus = 'approved' | 'pending' | 'rejected';
/**
 * How a script is converted: structured (the default: markers like @passage build the story as the writer marks it, and
 * a script without markers converts scene by scene, nothing invented) or adaptation (which also suggests choices).
 */
export type ConversionMode = 'structured' | 'adaptation';
/** What a saved project may say: also the retired "faithful" mode, which converted exactly as structured does. */
export type SavedMode = ConversionMode | 'faithful';

/** The mode a saved project's mode means now: "faithful" (retired) is structured. */
export function conversionMode(mode: string | undefined): ConversionMode {
  return mode === 'adaptation' ? 'adaptation' : 'structured';
}

/**
 * The mode a conversion uses unless told otherwise (Import page and CLI). Structured: markers like @passage and
 * choices build the story as the writer marks it, and a script without markers still converts scene by scene.
 */
export const DEFAULT_MODE: ConversionMode = 'structured';

export interface SourceRef {
  documentId: string;
  line: number; // 1-based
  endLine?: number;
}

export interface SourceDocument {
  id: string;
  fileName: string;
  format: SourceFormat;
  sha256: string;
  byteLength: number;
  text: string; // original source is preserved verbatim
  /**
   * The file this text was taken from, when it wasn't text (Word, PDF, Final Draft, Twine). Its bytes
   * live in the browser like other media (and in saved project files), under `id`.
   */
  original?: OriginalFile;
}

export interface OriginalFile {
  id: string;
  name: string;
  mime: string;
  byteLength: number;
}

/** Every original file the project keeps (see SourceDocument.original). */
export function referencedOriginals(project: { sources: { original?: OriginalFile }[] }): OriginalFile[] {
  return project.sources.flatMap((s) => (s.original ? [s.original] : []));
}

export type SourceFormat = 'txt' | 'fountain' | 'md' | 'ink' | 'twee';

export interface Character {
  id: string;
  displayName: string;
  aliases: string[];
  /** Browser text-to-speech voice used in Playtest and the playable story. */
  voice?: VoiceSettings;
  /** A picture of the character, shown while they speak (Playtest, the playable story, Unity). */
  portrait?: ImageRef;
}

export interface Item {
  id: string;
  displayName: string;
  consumable: boolean;
  /**
   * Something the player found out rather than picked up (@learn): kept in the Journal, not the inventory. It works
   * like any item (has_<id> in Ink, `knows id` or `has id` in conditions); its displayName is what they learned.
   */
  clue?: true;
  origin: Provenance;
}

export type VariableType = 'bool' | 'int' | 'string';
export interface Variable {
  id: string;
  type: VariableType;
  initial: boolean | number | string;
  /** A stat the player sees (@stat): its label ("Charm"). Players show it with its value, and note each change. */
  stat?: string;
  /** Generated for a `seen` condition: the passage it says the player has been through (see seen.ts). Never saved. */
  seen?: string;
  origin: Provenance;
}

// Condition expression tree — never arbitrary strings that could be executed.
export type CompareOp = '==' | '!=' | '>' | '>=' | '<' | '<=';
export type Condition =
  | { type: 'has_item'; itemId: string }
  /** The player has been through the passage before (and left it). Played as a generated variable; see seen.ts. */
  | { type: 'seen'; passageId: string }
  | { type: 'not'; condition: Condition }
  | { type: 'compare'; variableId: string; op: CompareOp; value: boolean | number | string }
  | { type: 'and'; conditions: Condition[] }
  | { type: 'or'; conditions: Condition[] };

export type Effect =
  | { type: 'give_item'; itemId: string }
  | { type: 'take_item'; itemId: string }
  | { type: 'set_var'; variableId: string; value: boolean | number | string }
  | { type: 'add_var'; variableId: string; amount: number };

/**
 * Lines shown only while conditions hold (@if … @else … @endif in a script): `when` on a dialogue, action, transition or
 * effect block. All must hold. In Ink, consecutive blocks with the same conditions become one conditional block.
 */
export type When = { when?: Condition[] };

export type ContentBlock =
  | ({ type: 'dialogue'; /** A stable id (see ids.ts), written into the Ink as #id:… so readers can tell lines apart even when their words change. */ id?: string; speakerId: string; text: string; parenthetical?: string; /** How the voice is heard: V.O. (voice-over), O.S. (off screen) or O.C. (off camera). */ extension?: string; audio?: AudioRef; origin: Provenance; source?: SourceRef } & When)
  | ({ type: 'action'; id?: string; text: string; origin: Provenance; source?: SourceRef } & When)
  | ({ type: 'transition'; id?: string; text: string; origin: Provenance; source?: SourceRef } & When)
  | { type: 'note'; text: string; origin: Provenance; source?: SourceRef } // preserved, emitted as Ink comment
  | ({ type: 'effect'; effect: Effect; origin: Provenance; review?: ReviewStatus; source?: SourceRef } & When)
  | { type: 'unsupported'; text: string; reason: string; origin: Provenance; source?: SourceRef }
  /** A Continue break: what follows appears only once the reader chooses Continue. */
  | { type: 'pause'; origin: Provenance; source?: SourceRef }
  /**
   * An exit to the game: the dialogue stops here and the game plays (a fight, exploring, a puzzle)
   * until it resumes the story, where it left off or at another passage. `name` is how the game
   * knows which exit it is; `note` says what the game should do.
   */
  | { type: 'exit'; name: string; note?: string; origin: Provenance; source?: SourceRef }
  /**
   * A cue for the game at this point: music, a sound, a camera shake, anything the game reacts to. In Ink it's a tag
   * (#music:calm, #shake) on the next line; Unity's NarrativeCuePlayer plays it without code. `audio` is the sound
   * the writer attached (the same for every cue with the same name and value; see cues.ts), which Playtest, the
   * playable web page and the Unity package play.
   */
  | { type: 'cue'; name: string; value?: string; audio?: AudioRef; origin: Provenance; source?: SourceRef };

/** The choice text of a Continue break, the exit prefix and exitOf live in readerCore.ts, shared with the playable page. */
export { CONTINUE_TEXT, EXIT_PREFIX, exitOf } from './readerCore';

/** An exit's name made safe for code: letters, digits and underscores. */
export function exitName(name: string): string {
  return slugify(name) || 'exit';
}

/** Tags Pen to Ink writes itself, which a cue can't be called. */
export const RESERVED_TAGS = new Set(RESERVED_TAG_NAMES);

/** A cue's name made safe for a tag (letters, digits and underscores), never one of Pen to Ink's own tags. */
export function cueName(name: string): string {
  const n = slugify(name) || 'cue';
  return RESERVED_TAGS.has(n) ? `${n}_cue` : n;
}

/** A cue's value made safe for a tag: no # or line breaks, spaces tidied. */
export function cueValue(value: string | undefined): string | undefined {
  const v = (value ?? '').replace(/[#\n\r]/g, ' ').replace(/\s+/g, ' ').trim();
  return v || undefined;
}

/** A cue as its Ink tag text, e.g. "music:calm" or "shake". */
export function cueTag(name: string, value?: string): string {
  const v = cueValue(value);
  return v ? `${cueName(name)}:${v}` : cueName(name);
}

export interface Choice {
  id: string;
  text: string;
  target: string; // passage id, or the literal 'END', or 'LEAVE' (back to the world; see conversations.ts)
  conditions: Condition[]; // implicitly AND-ed
  effects: Effect[];
  once: boolean; // '*' (once-only) vs '+' (sticky) in Ink
  /** While its conditions hold, it's the only choice in the passage (see forced.ts). */
  forced?: boolean;
  origin: Provenance;
  review: ReviewStatus;
  source?: SourceRef;
  /** For a generated choice: who suggested it ('heuristic', 'rule:<name>' or 'model:<name>@<revision>', see proposals.ts). */
  suggester?: string;
}

export interface Passage {
  id: string;
  title: string;
  sourceId?: string; // e.g. scene_01
  sceneHeading?: string;
  /** A picture for the scene, shown when the passage begins. */
  image?: ImageRef;
  /** A cutscene: players see only its dialogue, one line at a time, going on by itself (see players.ts). */
  cutscene?: boolean;
  /** The act the passage belongs to: an id in StoryProject.acts (absent = in no act; see acts.ts). */
  act?: string;
  /** The conversation the passage belongs to: an id in StoryProject.conversations (absent = in none; see conversations.ts). */
  conversation?: string;
  /** Set only on the world passage that withWorld() derives for playing and checking; never saved. */
  hub?: true;
  content: ContentBlock[];
  choices: Choice[];
  divert?: string; // unconditional continuation when there are no choices: a passage id, 'END' or 'LEAVE'
  isEnding: boolean;
  /**
   * Set when the conversion, not the source or the writer, decided where this passage goes (see flowNote): a script
   * flows from one passage to the next, while in Ink and Twine a passage that says nowhere to go is an ending.
   * Cleared when the writer sets "Then" themselves.
   */
  flowDefault?: 'next_passage' | 'last_passage' | 'source_ends' | 'conversation_ends';
  origin: Provenance;
  review: ReviewStatus;
  source?: SourceRef;
}

/** An act: a titled group of passages (Passage.act; @act in a script). Acts only group passages: the story plays the same. */
export interface Act {
  id: string;
  title: string;
}

/**
 * A conversation: a chunk of the story the player can start from the world (in a game, by walking up to someone),
 * whenever its `opens` conditions hold. It starts at the passage with the same id, and goes back to the world when it
 * reaches LEAVE. Passages name theirs in Passage.conversation. See conversations.ts.
 */
export interface Conversation {
  id: string;
  title: string;
  /** All must hold for the conversation to be open (none: always open). */
  opens: Condition[];
}

export interface StoryProject {
  schemaVersion: string;
  project: {
    id: string;
    title: string;
    author?: string;
    startPassage: string;
    mode: SavedMode;
  };
  sources: SourceDocument[];
  characters: Character[];
  items: Item[];
  variables: Variable[];
  passages: Passage[];
  /** The story's acts, in order (absent or empty = no acts). Passages name theirs in Passage.act. */
  acts?: Act[];
  /** The story's conversations, in order (absent or empty = none). Passages name theirs in Passage.conversation. */
  conversations?: Conversation[];
  /**
   * Each conversation stands on its own (@standalone in a script; Story settings): the game starts each one, whenever it
   * likes, and none has to be reached from the start or opened by another. Checks treat every conversation as a
   * beginning, and Playtest can play any one by itself. See conversations.ts.
   */
  standaloneConversations?: true;
  // When importing Ink, the original Ink is passed through instead of regenerated.
  inkPassthrough?: string;
  /** Passage positions dragged by hand on the story map (UI only; absent = automatic layout). */
  layout?: Record<string, { x: number; y: number }>;
  /** How the story looks when played in a game engine (absent = defaults). */
  presentation?: {
    /** The story panel's look in every engine (Unity and Unreal share it). */
    panel?: UnityTheme;
    /** The old name of `panel` (projects saved before it was renamed): still read, never written. See panelThemeOf. */
    unity?: UnityTheme;
    /** Players see only the dialogue: narration, transitions, scene headings and parentheticals are left out of what they get (see players.ts). */
    dialogueOnly?: boolean;
  };
  /**
   * Translations brought in from a filled-in translation sheet (see export/translations.ts): language codes in
   * the order they were added, and each text's translations by its key (translationKey of the source text).
   */
  translations?: { languages: string[]; strings: Record<string, Record<string, string>> };
  /** Long voice-session recordings that lines' clips were cut from (see src/core/session.ts). */
  sessions?: SessionRef[];
}

/**
 * The Unity story UI's look, chosen on the Export page and exported as NarrativeBridgeTheme.json
 * (the developer can change it further in Unity's Inspector). Colours are #rrggbb.
 */
/**
 * The story panel's look and behaviour, in Unity and Unreal (presentation.panel). Every field is described, with its
 * range and default, in UNITY_THEME_FIELDS (src/core/export/unityTheme.ts), which also checks saved
 * values; the generated NarrativeTheme (C#) has the same fields.
 */
export interface UnityTheme {
  preset: 'book' | 'night' | 'minimal' | 'custom';
  // Colours
  background: string;
  text: string;
  /** Choice buttons and the Continue button. */
  accent: string;
  /** Stage directions, transitions, choices made and the status line. */
  muted: string;
  speakerColour: string;
  sceneColour: string;
  buttonColour: string;
  choiceTextColour: string;
  borderColour: string;
  // Panel
  layout: 'bottom' | 'center' | 'left' | 'right' | 'full' | 'custom';
  /** The panel's corners as fractions of the screen (origin bottom-left); used by the custom layout. */
  panelXMin: number;
  panelYMin: number;
  panelXMax: number;
  panelYMax: number;
  /** How opaque the story panel is, 0–1. */
  panelOpacity: number;
  padding: number;
  borderWidth: number;
  // Text
  /** Text size in pixels at the reference resolution (the UI scales with the screen). */
  fontSize: number;
  lineSpacing: number;
  /** Space between lines of the story, as a fraction of the text size. */
  paragraphSpacing: number;
  textAlign: 'left' | 'center' | 'right';
  /** history: everything so far scrolls; scene: cleared at each new scene; line: only the latest line. */
  transcript: 'history' | 'scene' | 'line';
  showChoiceHistory: boolean;
  // Speakers and scenes
  showSpeakers: boolean;
  speakerStyle: 'above' | 'inline';
  speakerScale: number;
  speakerUppercase: boolean;
  showParentheticals: boolean;
  showSceneHeadings: boolean;
  sceneScale: number;
  sceneUppercase: boolean;
  // Typing and pacing
  /** Typewriter speed in characters per second; 0 shows each line at once. */
  charactersPerSecond: number;
  /** Extra pause, in seconds, after . ! ? and other sentence ends while typing. */
  punctuationPause: number;
  /** Each new line fades in over this many seconds. */
  lineFade: number;
  clickToSkip: boolean;
  /** Go on past Continue breaks by itself, after autoAdvanceDelay seconds. */
  autoAdvance: boolean;
  autoAdvanceDelay: number;
  // Choices and buttons
  showChoiceNumbers: boolean;
  choiceAlign: 'left' | 'center';
  choiceScale: number;
  /** Button height as a multiple of the text size. */
  choiceHeight: number;
  choiceSpacing: number;
  buttonOpacity: number;
  buttonHoverOpacity: number;
  continueLabel: string;
  continueArrow: boolean;
  endLabel: string;
  /** Choices that need an item or a value the reader doesn't have yet, shown greyed out with what they need. */
  showLockedChoices: boolean;
  /** Before what a locked choice needs, e.g. "Needs" → "Needs Brass Key". */
  lockedLabel: string;
  // Toolbar
  /** Restart, Save and Load buttons under the story. */
  showToolbar: boolean;
  showRestart: boolean;
  showSave: boolean;
  showLoad: boolean;
  showStatus: boolean;
  restartLabel: string;
  saveLabel: string;
  loadLabel: string;
  /** A Settings button: text size, typing speed, auto-advance, high contrast and voice volume, for the player. */
  showSettings: boolean;
  settingsLabel: string;
  // Scene pictures
  /** Scene pictures fill the screen behind the panel. */
  showPictures: boolean;
  pictureFit: 'cover' | 'contain';
  /** Darkens the picture behind the panel, 0–0.9. */
  pictureDim: number;
  pictureFade: number;
  // Character portraits
  /** The speaking character's portrait (see Character.portrait). */
  showPortraits: boolean;
  /** above: standing on top of the panel; inside: within the panel, beside the text. */
  portraitPlacement: 'above' | 'inside';
  /** alternate: each new speaker takes the other side, as in a conversation. */
  portraitSide: 'left' | 'right' | 'alternate';
  /** Height in pixels at the reference resolution. */
  portraitHeight: number;
  portraitMirrorRight: boolean;
  portraitFade: number;
  /** Keep the last speaker's portrait during narration (otherwise it's hidden). */
  keepPortraitForNarration: boolean;
  // Screen and sound
  referenceWidth: number;
  referenceHeight: number;
  /** 0 scales the UI with the screen's width, 1 with its height. */
  matchWidthOrHeight: number;
  voiceVolume: number;
}

export function itemVar(itemId: string): string {
  return `has_${itemId}`;
}

/** The text with accents taken off its letters ("Café" → "Cafe"); other scripts are left as they are. */
export function foldAccents(s: string): string {
  return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * A short stable code for a name that has no letters A to Z (e.g. "東京の夜"), so it still gets a name of
 * its own in file and package names instead of a blank or the same fallback as every other such story.
 */
export function nameCode(s: string): string {
  return fnv1a(s.trim()).slice(0, 6);
}

/** Deterministic, Ink-safe identifier (letters, digits, underscore; cannot start with a digit). */
export function slugify(s: string): string {
  let out = foldAccents(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48)
    .replace(/_+$/g, '');
  if (/^[0-9]/.test(out)) out = `s_${out}`;
  return out;
}

/** The name exports are saved under: the project id with hyphens ("the_last_train" → "the-last-train"). */
export function fileBase(project: { project: { id: string } }): string {
  return project.project.id.replace(/_+/g, '-').replace(/^-+|-+$/g, '') || 'story';
}

/** Returns an id unique within `taken`, appending _2, _3... and records it. */
export function uniqueId(base: string, taken: Set<string>, fallback = 'id'): string {
  const root = slugify(base) || fallback;
  let id = root;
  let n = 2;
  while (taken.has(id) || RESERVED.has(id)) id = `${root}_${n++}`;
  taken.add(id);
  return id;
}

// Ink keywords and identifiers we must never emit as knot/variable names.
const RESERVED = new Set([
  'end', 'done', 'end_', 'true', 'false', 'not', 'and', 'or', 'mod', 'var', 'const', 'list',
  'function', 'return', 'include', 'external', 'else', 'temp', 'stopping', 'cycle', 'shuffle', 'once',
]);

export function conditionItemIds(c: Condition, out = new Set<string>()): Set<string> {
  switch (c.type) {
    case 'has_item': out.add(c.itemId); break;
    case 'not': conditionItemIds(c.condition, out); break;
    case 'and': case 'or': c.conditions.forEach((x) => conditionItemIds(x, out)); break;
    case 'compare': break;
  }
  return out;
}

export function conditionVarIds(c: Condition, out = new Set<string>()): Set<string> {
  switch (c.type) {
    case 'compare': out.add(c.variableId); break;
    case 'not': conditionVarIds(c.condition, out); break;
    case 'and': case 'or': c.conditions.forEach((x) => conditionVarIds(x, out)); break;
    case 'has_item': break;
  }
  return out;
}

/** Choices and effects that are not rejected. Pending generated content is still emitted only when approved. */
export function isActive(r: ReviewStatus): boolean {
  return r === 'approved';
}
