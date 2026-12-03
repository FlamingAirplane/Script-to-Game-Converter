import type { Diagnostic, Severity } from '../core/diagnostics';
import type { StoryProject } from '../core/isr';
import { passageForEntity } from './projectOps';

// Plain-language wording for diagnostics, for writers. The technical message, code and stage stay
// available behind "details"; this only decides what is said first.

export const SEVERITY_LABEL: Record<Severity, string> = {
  error: 'must fix',
  review: 'needs your OK',
  warning: 'worth a look',
  info: 'note',
};

const TITLES: Record<string, string> = {
  INK_TARGET_MISSING: 'A choice leads to a scene that doesn’t exist.',
  CHOICE_NO_TARGET: 'A choice doesn’t lead anywhere yet.',
  CHOICE_TEXT_MISSING: 'A choice has no wording.',
  START_MISSING: 'The story has no valid first passage.',
  DUPLICATE_PASSAGE_ID: 'Two scenes share the same ID.',
  INVALID_PASSAGE_ID: 'A scene ID uses characters that aren’t allowed.',
  UNREACHABLE_PASSAGE: 'Readers can never reach this passage.',
  NO_AVAILABLE_CHOICES: 'Readers get stuck here: there’s no choice and no next passage.',
  ALL_CHOICES_CONDITIONAL: 'Readers could get stuck here if every locked choice stays locked.',
  NO_REACHABLE_ENDING: 'The story never reaches an ending.',
  ITEM_UNDECLARED: 'Something uses an item that hasn’t been created.',
  VAR_UNDECLARED: 'Something uses a variable that hasn’t been created.',
  ITEM_GIVEN_ONLY_BY_SUGGESTION: 'An item comes only from a suggestion you haven’t approved yet.',
  ITEM_NEVER_ACQUIRED: 'A choice needs an item the reader can never get.',
  CONDITION_TYPE_MISMATCH: 'A condition compares two things that don’t match.',
  CONDITION_BAD_OPERATOR: 'A condition uses a comparison that doesn’t work for this kind of value.',
  UNUSED_VARIABLE: 'A variable is created but never used.',
  UNUSED_ITEM: 'An item is created but never used.',
  EMPTY_PASSAGE: 'This scene has no text.',
  PAUSE_WITHOUT_TEXT: 'A Continue break has nothing to show on one side.',
  EXIT_NAME_REUSED: 'Two exits to the game share a name.',
  CUE_WITHOUT_SOUND: 'A cue has no sound attached.',
  CUE_NAME_TYPO: 'A cue’s name looks like a typo.',
  EXIT_THEN_END: 'The story ends right after an exit to the game.',
  IMAGE_WITHOUT_TEXT: "A scene picture won't show: the scene has no text.",
  FORCED_WITHOUT_CONDITION: 'A forced choice has no condition, so it changes nothing.',
  MULTIPLE_DIVERTS: 'This scene says where to go next more than once.',
  UNAPPROVED_GENERATED: 'A suggestion is waiting for your OK.',
  SUGGESTION_DROPPED: 'A suggestion was set aside because it wouldn’t fit the story.',
  UNSUPPORTED_CONSTRUCT: 'Part of your script couldn’t be converted, so it was kept as a note.',
  PARSE_AMBIGUOUS_CUE: 'We weren’t sure whether this line is a character’s name.',
  ITEM_AUTO_DECLARED: 'An item was created for you because the script uses it.',
  VAR_AUTO_DECLARED: 'A variable was created for you because the script uses it.',
  INPUT_FORMAT_SNIFFED: 'Your file’s format was recognised from its contents.',
  INPUT_CONVERTED: 'Your file was converted so Pen to Ink can read it. All the words are kept.',
  INPUT_TOO_LARGE: 'This file is too large (over 5 MB).',
  INPUT_BINARY: 'This file isn’t plain text.',
  INPUT_ENCODING: 'Some characters in this file couldn’t be read.',
  INPUT_EMPTY: 'No story text was found.',
  INK_COMPILE_ERROR: 'The story couldn’t be built.',
  INK_COMPILE_WARNING: 'The story builder raised a warning.',
  RUNTIME_ERROR: 'Something went wrong while playing the story.',
  RUNTIME_NO_ENDING: 'Test playthroughs never reached an ending.',
  RUNTIME_UNVISITED: 'Test playthroughs never reached this passage.',
  RUNTIME_GATE_NEVER_OPEN: 'A locked choice never opened in test playthroughs.',
  WORLD_UNREACHABLE: 'Nothing leads back to the “Where to next?” page, so no conversation can start.',
  CONVERSATION_NO_START: 'A conversation has no scene to start with.',
  CONVERSATION_NEVER_OPENS: 'A conversation can never open, whatever the player does.',
  FINALE_NEVER_OPENS: 'The story can never reach its ending: the last conversation never opens.',
  OPENS_OUTSIDE_CONVERSATION: 'An “@opens” line isn’t inside a conversation, so it does nothing.',
  IF_NOT_CLOSED: 'An “@if” has no “@endif”, so it runs to the end of the scene.',
  ELSE_WITHOUT_IF: 'An “@else” has no “@if” before it.',
  ENDIF_WITHOUT_IF: 'An “@endif” has no “@if” before it.',
  SEEN_UNKNOWN_PASSAGE: '“seen” names a scene that doesn’t exist.',
  INK_CONVERTED_PARTLY: 'Part of this Ink story couldn’t be turned into scenes you can edit.',
  INK_KEPT_AS_WRITTEN: 'This Ink story is kept exactly as written: it plays, but edits here won’t change it.',
  INPUT_NOTE: 'A note about how your file was read.',
  TWINE_CODE_SKIPPED: 'Some Twine code was left out; it stays in your original file.',
  TWINE_FORMAT: 'This Twine story uses a format whose code may not all come across.',
  TWINE_STORYDATA: 'The Twine story’s settings couldn’t be read, so its first scene was guessed.',
  SCHEMA_INVALID: 'This project file is damaged or incomplete.',
  SCHEMA_VERSION_MISMATCH: 'This project was saved by a different version of Pen to Ink.',
  EXPORT_FILE_MISSING: 'The package is missing a file it needs.',
  EXPORT_INK_MISMATCH: 'The package’s story doesn’t match the story here.',
  EXPORT_JSON_INVALID: 'A file in the package is damaged.',
  EXPORT_PATH_UNSAFE: 'A file in the package has a name that isn’t safe.',
  INTEGRATION_UNPINNED: 'The game engine plug-in version isn’t pinned.',
};

export interface FriendlyDiagnostic {
  title: string;
  /** The specific technical message, shown under the title when it adds information. */
  detail?: string;
  where?: string;
}

export function friendly(d: Diagnostic, project?: StoryProject): FriendlyDiagnostic {
  const title = TITLES[d.code] ?? d.message;
  const pid = project ? passageForEntity(project, d.entityId, d.details?.passageId) : undefined;
  const where = pid ? project!.passages.find((p) => p.id === pid)?.title : undefined;
  return { title, detail: title === d.message ? undefined : d.message, where };
}
