import { conditionToInk, effectToInk } from '../../core/inkgen';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import { type Choice, type CompareOp, type Condition, type Effect, type StoryProject } from '../../core/isr';
import { Badge, ProvenanceBadge } from '../common';
import { conditionInWords, describeCondition, effectInWords } from '../../core/gating';
import { useDevTools } from '../devTools';
import { askText } from '../ask';
import { SceneOptions } from '../SceneOptions';
import { AutoText } from './ContentBlocks';

export function ChoiceEditor({
  choice,
  project,
  onChange,
  onReview,
  onDelete,
  onGo,
  onNewTarget,
  onNewItem,
}: {
  choice: Choice;
  project: StoryProject;
  onChange: (fn: (c: Choice) => void) => void;
  onReview: (s: Choice['review']) => void;
  onDelete: () => void;
  onGo: () => void;
  /** Opens the New scene form for a scene this choice leads to. */
  onNewTarget: () => void;
  /** Makes a new item with this name, and has the choice need it ('condition') or give it ('effect'). */
  onNewItem?: (name: string, as: 'condition' | 'effect') => void;
}) {
  const showForced = !!choice.forced || choice.conditions.length > 0;
  const dev = useDevTools();
  return (
    <div className={`choice choice-${choice.review}`}>
      <div className="choice-main">
        <button
          className={`choice-bullet ${choice.once ? 'once' : ''}`}
          aria-pressed={choice.once}
          aria-label={choice.once ? 'Once only (click: can be picked every time)' : 'Can be picked every time (click: once only)'}
          title={choice.once ? 'Once only: it disappears after it has been picked. Click to let it be picked every time.' : 'Can be picked every time. Click to make it once only.'}
          onClick={() => onChange((c) => (c.once = !c.once))}
        >
          {/* Ink's own marks for developers; for a writer, a "+" here would read as "add". */}
          {dev ? (choice.once ? '*' : '+') : choice.once ? '1×' : '↻'}
        </button>
        <AutoText className="input choice-text" singleLine value={choice.text} onChange={(v) => onChange((c) => (c.text = v))} label="Choice text" />
        <span className="choice-arrow" aria-hidden>
          →
        </span>
        <select
          className="input small target"
          aria-label="Where this choice leads"
          title={choice.target === 'END' ? 'The end' : choice.target === 'LEAVE' ? 'Back to the world' : (project.passages.find((p) => p.id === choice.target)?.title ?? choice.target)}
          value={choice.target} onChange={(e) => (e.target.value === '__new' ? onNewTarget() : onChange((c) => (c.target = e.target.value)))}>
          {!project.passages.some((p) => p.id === choice.target) && choice.target !== 'END' && choice.target !== 'LEAVE' && <option value={choice.target}>⚠ {choice.target || '(none)'}</option>}
          <option value="END">— End —</option>
          {(project.conversations?.length || choice.target === 'LEAVE') && <option value="LEAVE">— Back to the world —</option>}
          <option value="__new">+ A new scene…</option>
          <SceneOptions project={project} heading="Leads to…" />
        </select>
        <button className="icon" title="Open the scene this leads to" aria-label="Open the scene this leads to" disabled={choice.target === 'END' || choice.target === 'LEAVE'} onClick={onGo}>
          <ArrowUpRight size={15} aria-hidden />
        </button>
        <button className="icon icon-danger" title="Delete this choice" aria-label="Delete this choice" onClick={onDelete}>
          <Trash2 size={15} aria-hidden />
        </button>
      </div>
      <div className="choice-logic">
        {choice.origin !== 'source' && (
          <span className="dev-only">
            <ProvenanceBadge origin={choice.origin} />
          </span>
        )}
        {choice.review !== 'approved' && (
          <Badge
            tone={choice.review === 'pending' ? 'review' : 'muted'}
            title={choice.review === 'pending' ? 'Pending: a suggestion waiting for your OK. Until then it’s left out of Playtest and the export' : 'Rejected: left out of the story'}
          >
            {choice.review}
          </Badge>
        )}
        {choice.conditions.map((cond, i) => (
          <span key={`c${i}`} className="chip cond" title={`Condition: the choice only appears when this is true. In Ink: ${conditionToInk(cond)}`}>
            if{' '}
            {cond.type === 'compare' && typeof cond.value === 'number' ? (
              <CompareEditor cond={cond} project={project} onChange={(next) => onChange((c) => (c.conditions[i] = next))} />
            ) : (
              conditionInWords(cond, project)
            )}
            <button className="chip-x" aria-label="Remove this condition" title="Remove this condition" onClick={() => onChange((c) => c.conditions.splice(i, 1))}>
              ×
            </button>
          </span>
        ))}
        {choice.effects.map((e, i) => (
          <span key={`e${i}`} className="chip effect" title={`Effect: what happens when the player picks this choice. In Ink: ${effectToInk(e).replace(/^~ /, '')}`}>
            {e.type === 'add_var' ? (
              <AmountEditor effect={e} project={project} onChange={(next) => onChange((c) => (c.effects[i] = next))} />
            ) : (
              effectInWords(e, project)
            )}
            <button className="chip-x" aria-label="Remove this effect" title="Remove this effect" onClick={() => onChange((c) => c.effects.splice(i, 1))}>
              ×
            </button>
          </span>
        ))}
        <AddCondition project={project} placeholder="+ if…" onAdd={(cond) => onChange((c) => c.conditions.push(cond))} onNewItem={onNewItem && ((name) => onNewItem(name, 'condition'))} />
        <AddEffect project={project} placeholder="+ then…" onAdd={(e) => onChange((c) => c.effects.push(e))} onNewItem={onNewItem && ((name) => onNewItem(name, 'effect'))} />
        {showForced && (
          <label className="check small choice-forced">
            <input type="checkbox" checked={!!choice.forced} onChange={(e) => onChange((c) => (e.target.checked ? (c.forced = true) : delete c.forced))} />{' '}
            <span title="Forced: once its condition is true, this is the only choice here, so the player has to take it">forced</span>
          </label>
        )}
        {choice.once && <span className="muted small choice-once">once only</span>}
        {choice.review === 'pending' && (
          <span className="choice-review">
            <button className="btn tiny ok" onClick={() => onReview('approved')}>
              Approve
            </button>
            <button className="btn tiny" onClick={() => onReview('rejected')}>
              Reject
            </button>
          </span>
        )}
        {choice.review === 'rejected' && (
          <button className="btn tiny" onClick={() => onReview('pending')}>
            Restore
          </button>
        )}
      </div>
      {choice.forced && (
        <p className={`small choice-forced-note ${choice.conditions.length ? 'muted' : 'sev-warning'}`}>
          {choice.conditions.length
            ? `While this is true (${choice.conditions.map((x) => describeCondition(x, project)).join(' and ')}), it’s the only choice here.`
            : 'Add a condition (+ if…) for this to do anything: the player is forced to take it once the condition is true.'}
        </p>
      )}
    </div>
  );
}

const NEW_ITEM = '__new_item__';

/** What a comparison reads as, for a whole-number value. */
const OP_WORDS: [CompareOp, string][] = [
  ['>=', 'is at least'],
  ['<=', 'is at most'],
  ['==', 'is'],
  ['!=', 'is not'],
  ['>', 'is above'],
  ['<', 'is below'],
];

/** The name a value goes by: its stat label when it has one. */
function valueName(project: StoryProject, id: string): string {
  return project.variables.find((v) => v.id === id)?.stat ?? id;
}

/** "charm is at least [30]": a condition on a whole number, with its comparison and number editable in place. */
function CompareEditor({ cond, project, onChange }: { cond: Extract<Condition, { type: 'compare' }>; project: StoryProject; onChange: (c: Condition) => void }) {
  return (
    <span className="chip-edit">
      {valueName(project, cond.variableId)}{' '}
      <select className="chip-select" aria-label="How it compares" value={cond.op} onChange={(e) => onChange({ ...cond, op: e.target.value as CompareOp })}>
        {OP_WORDS.map(([op, words]) => (
          <option key={op} value={op}>
            {words}
          </option>
        ))}
      </select>{' '}
      <input
        className="chip-number"
        type="number"
        aria-label={`The number ${valueName(project, cond.variableId)} is compared with`}
        value={String(cond.value)}
        onChange={(e) => onChange({ ...cond, value: parseInt(e.target.value || '0', 10) || 0 })}
      />
    </span>
  );
}

/** "charm changes by [10]": a value going up or down, its amount editable in place (negative goes down). */
function AmountEditor({ effect, project, onChange }: { effect: Extract<Effect, { type: 'add_var' }>; project: StoryProject; onChange: (e: Effect) => void }) {
  return (
    <span className="chip-edit">
      {valueName(project, effect.variableId)} changes by{' '}
      <input
        className="chip-number"
        type="number"
        aria-label={`How much ${valueName(project, effect.variableId)} changes (negative: it goes down)`}
        value={String(effect.amount)}
        onChange={(e) => onChange({ ...effect, amount: parseInt(e.target.value || '0', 10) || 0 })}
      />
    </span>
  );
}

export function AddCondition({
  project,
  onAdd,
  label = 'Add a condition: show this choice only when…',
  placeholder = '+ condition',
  onNewItem,
}: {
  project: StoryProject;
  onAdd: (c: Condition) => void;
  label?: string;
  placeholder?: string;
  /** Offers "something new to carry": makes an item with the name typed, and needs it. */
  onNewItem?: (name: string) => void;
}) {
  const options = [
    ...project.items.flatMap((i) => [
      { label: i.clue ? `the player knows “${i.displayName}”` : `the player has ${i.displayName}`, cond: { type: 'has_item', itemId: i.id } as Condition },
      { label: i.clue ? `the player doesn’t know “${i.displayName}”` : `the player doesn’t have ${i.displayName}`, cond: { type: 'not', condition: { type: 'has_item', itemId: i.id } } as Condition },
    ]),
    ...project.variables.map((v) => ({
      label: v.type === 'int' ? `${v.stat ?? v.id} is at least 1` : v.type === 'bool' ? `${v.stat ?? v.id} is yes` : `${v.stat ?? v.id} is set`,
      cond: { type: 'compare', variableId: v.id, op: (v.type === 'int' ? '>=' : '==') as CompareOp, value: v.type === 'int' ? 1 : v.type === 'bool' ? true : '' } as Condition,
    })),
  ];
  if (!options.length && !onNewItem) return null;
  return (
    <select
      className="input tiny-select"
      aria-label={label}
      value=""
      onChange={async (e) => {
        if (e.target.value === NEW_ITEM) {
          const name = await askText('What does the player need to have?', '', { placeholder: 'For example: a lantern', ok: 'Add it' });
          if (name?.trim()) onNewItem?.(name.trim());
        } else if (e.target.value) onAdd(options[+e.target.value].cond);
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((o, i) => (
        <option key={i} value={i}>
          {o.label}
        </option>
      ))}
      {onNewItem && <option value={NEW_ITEM}>the player has something new…</option>}
    </select>
  );
}

function AddEffect({
  project,
  onAdd,
  placeholder = '+ effect',
  onNewItem,
}: {
  project: StoryProject;
  onAdd: (e: Effect) => void;
  placeholder?: string;
  /** Offers "the player gets something new": makes an item with the name typed, and gives it. */
  onNewItem?: (name: string) => void;
}) {
  const options: { label: string; e: Effect }[] = [
    ...project.items.flatMap((i) => [
      { label: i.clue ? `the player learns “${i.displayName}”` : `the player gets ${i.displayName}`, e: { type: 'give_item', itemId: i.id } as Effect },
      { label: i.clue ? `the player forgets “${i.displayName}”` : `the player loses ${i.displayName}`, e: { type: 'take_item', itemId: i.id } as Effect },
    ]),
    ...project.variables.map((v) =>
      v.type === 'int' ? { label: `${v.stat ?? v.id} goes up by 1`, e: { type: 'add_var', variableId: v.id, amount: 1 } as Effect } : { label: v.type === 'bool' ? `${v.stat ?? v.id} becomes yes` : `set ${v.stat ?? v.id}`, e: { type: 'set_var', variableId: v.id, value: v.type === 'bool' ? true : '' } as Effect },
    ),
  ];
  if (!options.length && !onNewItem) return null;
  return (
    <select
      className="input tiny-select"
      aria-label="Add an effect: what happens when picked"
      value=""
      onChange={async (e) => {
        if (e.target.value === NEW_ITEM) {
          const name = await askText('What does the player get?', '', { placeholder: 'For example: a lantern', ok: 'Add it' });
          if (name?.trim()) onNewItem?.(name.trim());
        } else if (e.target.value) onAdd(options[+e.target.value].e);
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((o, i) => (
        <option key={i} value={i}>
          {o.label}
        </option>
      ))}
      {onNewItem && <option value={NEW_ITEM}>the player gets something new…</option>}
    </select>
  );
}

export function EffectEditor({ effect, project, onChange }: { effect: Effect; project: StoryProject; onChange: (e: Effect) => void }) {
  if (effect.type === 'give_item' || effect.type === 'take_item')
    return (
      <span className="row">
        <select className="input small" value={effect.type} onChange={(e) => onChange({ ...effect, type: e.target.value as 'give_item' | 'take_item' })}>
          <option value="give_item">The player gets</option>
          <option value="take_item">The player loses</option>
        </select>
        <select className="input small" value={effect.itemId} onChange={(e) => onChange({ ...effect, itemId: e.target.value })}>
          {project.items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.displayName}
            </option>
          ))}
        </select>
      </span>
    );
  if (effect.type === 'add_var') return <AmountEditor effect={effect} project={project} onChange={onChange} />;
  return (
    <span className="small" title={`In Ink: ${effectToInk(effect).replace(/^~ /, '')}`}>
      {effectInWords(effect, project)}
    </span>
  );
}
