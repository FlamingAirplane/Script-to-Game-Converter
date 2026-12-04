import { useMemo, useState } from 'react';
import { uniqueId, type StoryProject } from '../../core/isr';
import { ProvenanceBadge } from '../common';
import { VoicePicker } from '../VoiceControls';
import { CharacterPortrait } from '../CharacterPortrait';
import { StoryFiles } from '../StoryFiles';
import { RecordingsImport } from '../RecordingsImport';
import { formatMinutes, storyStats } from '../../core/stats';
import { DraftShelf } from '../Drafts';
import { DialogueOnlySetting } from '../DialogueOnlySetting';
import { StandaloneSetting } from '../StandaloneSetting';
import { type Update, mergeCharacter } from '../projectOps';
import { askConfirm } from '../ask';
import { SceneOptions } from '../SceneOptions';
import { useDevTools } from '../devTools';

export function StorySettings({ project, update, onKeepDraft, onRestoreDraft }: { project: StoryProject; update: Update; onKeepDraft: (label: string) => Promise<void>; onRestoreDraft: (id: number) => void }) {
  const dev = useDevTools();
  /** How a value's type reads to a writer. */
  const typeWords = (t: string) => (dev ? t : t === 'int' ? 'number' : t === 'bool' ? 'yes / no' : 'words');
  return (
    <div className="editor settings">
      <h2>Story settings</h2>
      <div className="ex-libris" aria-label="Bookplate">
        <span className="ex-libris-label">Ex Libris</span>
        <span className="ex-libris-title">{project.project.title || 'Untitled'}</span>
        {project.project.author && <span className="ex-libris-by">by {project.project.author}</span>}
        <span className="ex-libris-meta">
          {project.passages.length} {project.passages.length === 1 ? 'scene' : 'scenes'} · {project.characters.length} {project.characters.length === 1 ? 'character' : 'characters'}
          {dev && ` · ${project.project.mode} edition`}
        </span>
      </div>
      <div className="settings-grid">
        <label className="field">
          <span className="muted small">Title</span>
          <input className="input" value={project.project.title} onChange={(e) => update((d) => (d.project.title = e.target.value), `settings:project.title`)} />
        </label>
        <label className="field">
          <span className="muted small">Author</span>
          <input className="input" value={project.project.author ?? ''} onChange={(e) => update((d) => (d.project.author = e.target.value || undefined), `settings:project.author`)} />
        </label>
        <label className="field">
          <span className="muted small">Start scene</span>
          <select className="input" value={project.project.startPassage} onChange={(e) => update((d) => (d.project.startPassage = e.target.value))}>
            {(project.conversations?.length || project.project.startPassage === 'LEAVE') && <option value="LEAVE">The world (the player picks a conversation)</option>}
            <SceneOptions project={project} withIds={dev} />
          </select>
        </label>
        <div className="field dev-only">
          <span className="muted small">Mode · schema</span>
          <span>
            {project.project.mode} · ISR {project.schemaVersion}
          </span>
        </div>
      </div>
      <DialogueOnlySetting project={project} update={update} />
      <StandaloneSetting project={project} update={update} />

      <AtAGlance project={project} />
      <DraftShelf projectId={project.project.id} current={project} onKeep={onKeepDraft} onRestore={onRestoreDraft} />

      <h3>Characters</h3>
      <table className="table">
        <thead>
          <tr>
            <th className="dev-only">id</th>
            <th>Name</th>
            <th>Also written as</th>
            <th>Same person as…</th>
            <th>Voice</th>
            <th>Portrait</th>
          </tr>
        </thead>
        <tbody>
          {project.characters.map((c, i) => (
            <tr key={c.id}>
              <td className="mono small dev-only">{c.id}</td>
              <td>
                <input className="input small" aria-label={`Character name: ${c.displayName}`} value={c.displayName} onChange={(e) => update((d) => (d.characters[i].displayName = e.target.value), `settings:characters.displayName:${i}`)} />
              </td>
              <td className="muted small">{c.aliases.join(', ') || '—'}</td>
              <td>
                {project.characters.length > 1 && (
                  <select
                    className="input tiny-select"
                    value=""
                    aria-label={`Merge ${c.displayName} into another character`}
                    onChange={async (e) => {
                      const into = project.characters.find((x) => x.id === e.target.value);
                      if (!into || !(await askConfirm(`Merge ${c.displayName} into ${into.displayName}? All of ${c.displayName}’s lines will be spoken by ${into.displayName}.`, { ok: 'Merge them' }))) return;
                      update((d) => mergeCharacter(d, c.id, into.id));
                    }}
                  >
                    <option value="">merge into…</option>
                    {project.characters
                      .filter((x) => x.id !== c.id)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.displayName}
                        </option>
                      ))}
                  </select>
                )}
              </td>
              <td>
                <VoicePicker voice={c.voice} name={c.displayName} onChange={(voice) => update((d) => (d.characters[i].voice = voice), `settings:voice:${i}`)} />
              </td>
              <td>
                <CharacterPortrait character={c} update={update} />
              </td>
            </tr>
          ))}
          {!project.characters.length && (
            <tr>
              <td colSpan={6} className="muted small">
                No characters detected.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <h3>Recordings</h3>
      <RecordingsImport project={project} update={update} />

      <StoryFiles project={project} />

      <h3>Items and clues</h3>
      <p className="muted small">
        Things the player can carry, like a key. A <em>clue</em> is something they find out instead: it’s kept in their Journal, and its name is what
        they learned.
        <span className="dev-only">
          {' '}Each item is an Ink Boolean <code>has_&lt;id&gt;</code>; in a real game the host inventory should stay authoritative. Clues come from{' '}
          <code>@learn</code>.
        </span>
      </p>
      <table className="table">
        <thead>
          <tr>
            <th className="dev-only">id</th>
            <th>Name</th>
            <th title="Taken away when a choice that needs it is picked">Used up</th>
            <th>Clue</th>
            <th className="dev-only">Origin</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {project.items.map((it, i) => (
            <tr key={it.id}>
              <td className="mono small dev-only">{it.id}</td>
              <td>
                <input className="input small" aria-label={`Item name: ${it.displayName}`} value={it.displayName} onChange={(e) => update((d) => (d.items[i].displayName = e.target.value), `settings:items.displayName:${i}`)} />
              </td>
              <td>
                <input type="checkbox" aria-label={`${it.displayName} is used up when a choice that needs it is picked`} checked={it.consumable} onChange={(e) => update((d) => (d.items[i].consumable = e.target.checked))} />
              </td>
              <td>
                <input
                  type="checkbox"
                  aria-label={`${it.displayName} is a clue (kept in the Journal)`}
                  checked={!!it.clue}
                  onChange={(e) => update((d) => (e.target.checked ? (d.items[i].clue = true) : delete d.items[i].clue))}
                />
              </td>
              <td className="dev-only">
                <ProvenanceBadge origin={it.origin} />
              </td>
              <td>
                <button className="icon" title="Remove (anything that still uses it is listed under Things to check)" aria-label={`Remove ${it.displayName}`} onClick={() => update((d) => d.items.splice(i, 1))}>
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <NewEntry
        placeholder="A name, e.g. Lantern"
        label="+ Item"
        onAdd={(raw) =>
          update((d) => {
            const id = uniqueId(raw, new Set(d.items.map((x) => x.id)), 'item');
            d.items.push({ id, displayName: raw, consumable: false, origin: 'user_authored' });
          })
        }
      />

      <h3>Variables and stats</h3>
      <p className="muted small">
        A <em>stat</em> (<code>@stat</code>) is a number the player sees, with its label: players show it, and note each change (“+10 Charm”). Give a whole-number
        variable a label to make it one.
      </p>
      <table className="table">
        <thead>
          <tr>
            <th>{dev ? 'id' : 'Name'}</th>
            <th>Type</th>
            <th>{dev ? 'Initial' : 'Starts at'}</th>
            <th>{dev ? 'Stat label' : 'Players see it as'}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {project.variables.map((v, i) => (
            <tr key={v.id}>
              <td className="mono small">{v.id}</td>
              <td className="small">{typeWords(v.type)}</td>
              <td>
                {v.type === 'bool' ? (
                  <input type="checkbox" aria-label={`${v.id} starts as yes`} checked={v.initial === true} onChange={(e) => update((d) => (d.variables[i].initial = e.target.checked))} />
                ) : (
                  <input
                    className="input small"
                    aria-label={`What ${v.id} starts at`}
                    value={String(v.initial)}
                    onChange={(e) => update((d) => (d.variables[i].initial = v.type === 'int' ? parseInt(e.target.value || '0', 10) || 0 : e.target.value))}
                  />
                )}
              </td>
              <td>
                {v.type === 'int' && (
                  <input
                    className="input small"
                    placeholder="(hidden)"
                    aria-label={`${v.id}: the label players see (empty: not shown)`}
                    value={v.stat ?? ''}
                    onChange={(e) => update((d) => (e.target.value.trim() ? (d.variables[i].stat = e.target.value) : delete d.variables[i].stat), `settings:variables.stat:${i}`)}
                  />
                )}
              </td>
              <td>
                <button className="icon" aria-label={`Remove ${v.id}`} title="Remove (anything that still uses it is listed under Things to check)" onClick={() => update((d) => d.variables.splice(i, 1))}>
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <NewEntry
        placeholder="A name, e.g. trust"
        label={dev ? '+ Integer variable' : '+ Number'}
        onAdd={(raw) =>
          update((d) => {
            const id = uniqueId(raw, new Set([...d.variables.map((x) => x.id), ...d.items.map((x) => `has_${x.id}`)]), 'var');
            d.variables.push({ id, type: 'int', initial: 0, origin: 'user_authored' });
          })
        }
      />
    </div>
  );
}

/** Length, branching and who speaks how much, for planning reading time and voice sessions. */
function AtAGlance({ project }: { project: StoryProject }) {
  const st = useMemo(() => storyStats(project), [project]);
  const n = (v: number) => v.toLocaleString();
  return (
    <section className="glance" aria-labelledby="glance-head">
      <h3 id="glance-head">At a glance</h3>
      <dl className="glance-grid">
        <div>
          <dt>Words</dt>
          <dd>{n(st.words)}</dd>
        </div>
        <div>
          <dt>Reading time</dt>
          <dd>{formatMinutes(st.readingMinutes)}</dd>
        </div>
        <div>
          <dt>Choices</dt>
          <dd>
            {n(st.choices)}
            {st.conditionalChoices > 0 && <span className="muted small"> · {n(st.conditionalChoices)} conditional</span>}
          </dd>
        </div>
        <div>
          <dt>Endings</dt>
          <dd>{n(st.endings)}</dd>
        </div>
        <div>
          <dt>Spoken dialogue</dt>
          <dd>{formatMinutes(st.spokenMinutes)}</dd>
        </div>
      </dl>
      {st.characters.length > 0 && (
        <table className="table glance-cast">
          <caption className="muted small">Lines per character (rejected scenes are not counted)</caption>
          <thead>
            <tr>
              <th scope="col">Character</th>
              <th scope="col">Lines</th>
              <th scope="col">Words</th>
              <th scope="col">Clips</th>
            </tr>
          </thead>
          <tbody>
            {st.characters.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{n(c.lines)}</td>
                <td>{n(c.words)}</td>
                <td>
                  {c.clips}/{c.lines}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function NewEntry({ placeholder, label, onAdd }: { placeholder: string; label: string; onAdd: (v: string) => void }) {
  const [v, setV] = useState('');
  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) onAdd(v.trim());
        setV('');
      }}
    >
      <input className="input small" aria-label={placeholder} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
      <button className="btn tiny" type="submit" disabled={!v.trim()}>
        {label}
      </button>
    </form>
  );
}
