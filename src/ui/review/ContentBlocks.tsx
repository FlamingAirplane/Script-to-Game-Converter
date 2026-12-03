import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, GitBranch, Plus, Trash2 } from 'lucide-react';
import { cueName, type ContentBlock, type Passage, type StoryProject } from '../../core/isr';
import { ProvenanceBadge } from '../common';
import { CueSound, VoiceClip } from '../VoiceControls';
import type { AudioRef } from '../../core/audio';
import { type ChoiceDestination, choiceTextFor } from '../projectOps';
import { EffectEditor } from './ChoiceEditor';
import { conditionToInk } from '../../core/inkgen';
import { READER_NOTE_PREFIX } from '../../core/readerNotes';
import { askText } from '../ask';
import { conditionInWords } from '../../core/gating';

/** Cues the game is likely to know, with what their value means (see NarrativeCuePlayer in the Unity package). */
const CUE_SUGGESTIONS: [string, string][] = [
  ['music', 'Which track (e.g. calm); empty stops the music'],
  ['sound', 'Which sound (e.g. door_creak)'],
  ['ambience', 'Which background sound (e.g. rain); empty stops it'],
  ['shake', 'How strong, 0–1 (e.g. 0.5)'],
  ['stop_music', 'Nothing needed'],
  ['stop_ambience', 'Nothing needed'],
];

const NEW_CHARACTER = '__new_character__';

/** What each kind of line is called, in words a writer uses. */
const BLOCK_NAMES: Record<ContentBlock['type'], string> = {
  action: 'narration',
  dialogue: 'dialogue',
  transition: 'transition',
  note: 'note',
  effect: 'change',
  unsupported: 'kept as is',
  pause: 'break',
  exit: 'to game',
  cue: 'cue',
};

export function BlockRow({
  block,
  project,
  onChange,
  onDelete,
  onMove,
  onFocusLine,
  onCueSound,
  onToChoice,
  onAddBelow,
  onNewSpeaker,
  focusText,
}: {
  block: ContentBlock;
  project: StoryProject;
  /** Adds a new line just below this one (the same kind, or dialogue by the other speaker) and puts the cursor in it. */
  onAddBelow?: () => void;
  /** Makes a new character with this name and gives them this line. */
  onNewSpeaker?: (name: string) => void;
  /** Just added: put the typing cursor in its words (a new number each time it's asked). */
  focusText?: number;
  onChange: (b: ContentBlock) => void;
  onDelete: () => void;
  onMove: (dir: -1 | 1) => void;
  onFocusLine: (line: number) => void;
  /** Attaches a sound to every cue with this tag (or takes it away). */
  onCueSound: (tag: string, audio: AudioRef | undefined) => void;
  /** Opens the form that turns this line into a choice (only for lines of narration or dialogue). */
  onToChoice?: () => void;
}) {
  const touched = (b: ContentBlock): ContentBlock => ({ ...b, origin: b.origin === 'generated' ? 'generated' : 'user_authored' }) as ContentBlock;
  // A note a reader left (brought in from Export → Share for feedback): shown as a margin note to stand out.
  const fromReader = block.type === 'note' && block.text.startsWith(READER_NOTE_PREFIX);
  return (
    <div className={`block block-${block.type}${fromReader ? ' reader-note' : ''}`}>
      <div className="block-gutter">
        <span className="block-type">{fromReader ? 'a reader said' : BLOCK_NAMES[block.type]}</span>
        {block.source && (
          <button className="link mono small" onClick={() => onFocusLine(block.source!.line)} title="Show in source">
            L{block.source.line}
          </button>
        )}
        <ProvenanceBadge origin={block.origin} />
      </div>
      <div className="block-body">
        {'when' in block && block.when?.length ? (
          <div className="row wrap">
            {block.when.map((c, i) => (
              <span key={i} className="chip cond" title={`Shown only while this is true (@if). In Ink: ${conditionToInk(c)}`}>
                only if {conditionInWords(c, project)}
                <button
                  className="chip-x"
                  aria-label="Show it always"
                  title="Show it always"
                  onClick={() => {
                    const rest = block.when!.filter((_, j) => j !== i);
                    onChange(touched({ ...block, when: rest.length ? rest : undefined } as ContentBlock));
                  }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : null}
        {block.type === 'dialogue' && (
          <div className="row">
            <select
              className="input small speaker"
              aria-label="Who says this line"
              value={block.speakerId}
              onChange={async (e) => {
                if (e.target.value !== NEW_CHARACTER) return onChange(touched({ ...block, speakerId: e.target.value }));
                const name = await askText('What is the new character’s name?', '', { ok: 'Add the character' });
                if (name?.trim()) onNewSpeaker?.(name.trim());
              }}
            >
              {project.characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.displayName}
                </option>
              ))}
              {onNewSpeaker && <option value={NEW_CHARACTER}>+ New character…</option>}
            </select>
            <select
              className="input small voice-ext dev-only"
              value={block.extension ?? ''}
              aria-label="How the voice is heard"
              title="How the voice is heard: on screen, voice-over (V.O.), off screen (O.S.) or off camera (O.C.)"
              onChange={(e) => onChange(touched({ ...block, extension: e.target.value || undefined }))}
            >
              <option value="">on screen</option>
              <option value="V.O.">V.O.</option>
              <option value="O.S.">O.S.</option>
              <option value="O.C.">O.C.</option>
            </select>
            <input
              className="input small paren"
              placeholder="(parenthetical)"
              value={block.parenthetical ?? ''}
              onChange={(e) => onChange(touched({ ...block, parenthetical: e.target.value || undefined }))}
            />
            <span className="dev-only voice-tools">
            <VoiceClip block={block} voice={project.characters.find((c) => c.id === block.speakerId)?.voice} onChange={(audio) => onChange({ ...block, audio })} />
            </span>
          </div>
        )}
        {'text' in block && block.type !== 'unsupported' && (
          <AutoText
            value={block.text}
            onChange={(text) => onChange(touched({ ...block, text } as ContentBlock))}
            serif={block.type !== 'note' || fromReader}
            autoFocus={focusText}
            label={`${block.type === 'dialogue' ? 'Dialogue' : block.type === 'note' ? 'Note' : block.type === 'transition' ? 'Transition' : 'Narration'} text`}
            placeholder={
              block.type === 'dialogue'
                ? `What does ${project.characters.find((c) => c.id === block.speakerId)?.displayName ?? 'they'} say?`
                : block.type === 'action'
                  ? 'What happens? (narration the reader sees)'
                  : undefined
            }
          />
        )}
        {block.type === 'pause' && (
          <p className="pause-rule">
            <span>Continue</span> the reader clicks Continue here before reading on
          </p>
        )}
        {block.type === 'exit' && (
          <div className="exit-block">
            <p className="pause-rule exit-rule">
              <span>⇥ Back to the game</span> the dialogue stops; the game plays until it resumes the story
            </p>
            <div className="row wrap">
              <label className="field exit-name">
                <span className="muted small">Exit name (the game sees this)</span>
                <input className="input small mono" value={block.name} onChange={(e) => onChange(touched({ ...block, name: e.target.value.replace(/[^A-Za-z0-9_]+/g, '_').toLowerCase() }))} aria-label="Exit name" />
              </label>
              <label className="field exit-note">
                <span className="muted small">What happens in the game (a note for the developer)</span>
                <input className="input small" value={block.note ?? ''} placeholder="e.g. The player fights the wolves" onChange={(e) => onChange(touched({ ...block, note: e.target.value || undefined }))} aria-label="What happens in the game" />
              </label>
            </div>
          </div>
        )}
        {block.type === 'cue' && (
          <div className="exit-block">
            <p className="pause-rule exit-rule">
              <span>♪ Cue</span> the game reacts here (music, a sound, a shake); readers don’t see it
            </p>
            <div className="row wrap">
              <label className="field exit-name">
                <span className="muted small">Cue</span>
                <input
                  className="input small mono"
                  list="cue-names"
                  value={block.name}
                  onChange={(e) => onChange(touched({ ...block, name: e.target.value.replace(/[^A-Za-z0-9_]+/g, '_').toLowerCase() }))}
                  onBlur={() => onChange({ ...block, name: cueName(block.name) })}
                  aria-label="Cue name"
                />
                <datalist id="cue-names">
                  {CUE_SUGGESTIONS.map(([n]) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
              </label>
              <label className="field exit-note">
                <span className="muted small">{CUE_SUGGESTIONS.find(([n]) => n === block.name)?.[1] ?? 'Value (optional), e.g. which track or how strong'}</span>
                <input className="input small" value={block.value ?? ''} placeholder="e.g. calm" onChange={(e) => onChange(touched({ ...block, value: e.target.value || undefined }))} aria-label="Cue value" />
              </label>
            </div>
            <CueSound block={block} project={project} onSet={onCueSound} />
          </div>
        )}
        {block.type === 'unsupported' && (
          <div>
            <p className="muted small">Kept as an Ink comment — {block.reason}.</p>
            <pre className="mono small">{block.text}</pre>
          </div>
        )}
        {block.type === 'effect' && (
          <div className="row wrap">
            <EffectEditor effect={block.effect} project={project} onChange={(effect) => onChange({ ...block, effect })} />
            {block.review === 'pending' && (
              <>
                <button className="btn tiny ok" onClick={() => onChange({ ...block, review: 'approved' })}>
                  Approve
                </button>
                <button className="btn tiny" onClick={() => onChange({ ...block, review: 'rejected' })}>
                  Reject
                </button>
              </>
            )}
          </div>
        )}
      </div>
      <div className="block-actions" role="toolbar" aria-label={`Tools for this ${block.type === 'pause' ? 'break' : block.type === 'exit' ? 'exit' : block.type}`}>
        {onToChoice && (
          <button className="icon" title="Turn this line into a choice the player clicks" aria-label="Turn this line into a choice" onClick={onToChoice}>
            <GitBranch size={15} aria-hidden />
          </button>
        )}
        {onAddBelow && (
          <button className="icon" title="Add a line just below this one" aria-label="Add a line below" onClick={onAddBelow}>
            <Plus size={15} aria-hidden />
          </button>
        )}
        <button className="icon" title="Move up" aria-label="Move up" onClick={() => onMove(-1)}>
          <ArrowUp size={15} aria-hidden />
        </button>
        <button className="icon" title="Move down" aria-label="Move down" onClick={() => onMove(1)}>
          <ArrowDown size={15} aria-hidden />
        </button>
        <button className="icon icon-danger" title="Delete this line" aria-label="Delete this line" onClick={onDelete}>
          <Trash2 size={15} aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** The guided way to branch: turn a line into a choice, then say where it leads. */
export function LineToChoice({
  passage,
  project,
  index,
  text,
  onCancel,
  onMake,
}: {
  passage: Passage;
  project: StoryProject;
  index: number;
  text: string;
  onCancel: () => void;
  /** Makes the choice; returns an error to show, or null. */
  onMake: (text: string, to: ChoiceDestination) => string | null;
}) {
  const after = passage.content.length - index - 1;
  const [label, setLabel] = useState(() => choiceTextFor(text));
  const [dest, setDest] = useState(after > 0 ? '__rest' : '__new');
  const [error, setError] = useState('');
  const to: ChoiceDestination = dest === '__rest' ? { kind: 'rest' } : dest === '__new' ? { kind: 'new' } : { kind: 'existing', target: dest };
  return (
    <form
      className="line-to-choice"
      onSubmit={(e) => {
        e.preventDefault();
        setError(onMake(label, to) ?? '');
      }}
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
      aria-label="Turn this line into a choice"
    >
      <p className="small">
        <strong>⑂ Turn this line into a choice.</strong> <span className="muted">The line leaves the text and becomes a button the player clicks.</span>
      </p>
      <label className="field">
        <span className="muted small">What the button says</span>
        <input className="input" value={label} autoFocus onChange={(e) => setLabel(e.target.value)} aria-label="Choice text" />
      </label>
      <label className="field">
        <span className="muted small">Where it leads</span>
        <select className="input small" value={dest} onChange={(e) => setDest(e.target.value)} aria-label="Where the choice leads">
          {after > 0 && (
            <option value="__rest">
              A new scene with the {after} line{after === 1 ? '' : 's'} after this one
            </option>
          )}
          <option value="__new">A new, empty scene</option>
          {project.passages
            .filter((p) => p.id !== passage.id)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          <option value="END">The end of the story</option>
          {!!project.conversations?.length && <option value="LEAVE">Back to the world (the conversation ends)</option>}
        </select>
      </label>
      {dest === '__rest' && (
        <p className="muted small">This scene will stop at the choice. What follows{passage.choices.length ? ', and its choices,' : ''} moves into the new scene.</p>
      )}
      {dest !== '__rest' && after > 0 && <p className="muted small">The lines after this one stay here; the player reads them before choosing.</p>}
      {error && <p className="error-text small">{error}</p>}
      <div className="row">
        <button type="submit" className="btn tiny ok">
          Make the choice
        </button>
        <button type="button" className="btn tiny" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** A text field that grows to fit its words. `singleLine`: Enter doesn't add a line break (a choice's text, say), but long words still wrap. */
export function AutoText({
  value,
  onChange,
  serif,
  label,
  className,
  singleLine,
  placeholder,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  serif?: boolean;
  label: string;
  className?: string;
  singleLine?: boolean;
  placeholder?: string;
  /** Put the typing cursor here whenever this changes to a new truthy value (a line just added). */
  autoFocus?: number | boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!autoFocus || !ref.current) return;
    ref.current.focus();
    ref.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [autoFocus]);
  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };
  useEffect(fit, [value]);
  // Re-measure when the column width changes (panels opening/closing, window resize).
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let width = el.clientWidth;
    let frame = 0;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      // Resize on the next frame so changing the height doesn't re-trigger this observer in the same frame.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);
  return (
    <textarea
      ref={ref}
      rows={1}
      aria-label={label}
      placeholder={placeholder}
      className={className ?? `autotext ${serif ? 'serif' : 'mono small'}`}
      value={value}
      onChange={(e) => onChange(singleLine ? e.target.value.replace(/\s*\n\s*/g, ' ') : e.target.value)}
      onKeyDown={singleLine ? (e) => e.key === 'Enter' && e.preventDefault() : undefined}
    />
  );
}
