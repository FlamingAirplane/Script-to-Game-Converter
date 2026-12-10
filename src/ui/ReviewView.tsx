import { useEffect, useMemo, useRef, useState } from 'react';
import { reviewAll } from '../core/adapt';
import { type Conversation, type Passage, type StoryProject } from '../core/isr';
import type { ProcessedStory } from '../core/pipeline';
import { Badge, ProvenanceBadge, SeverityIcon } from './common';
import { friendly } from './friendly';
import { setCueSound } from '../core/cues';
import { ScenePicture } from './ScenePicture';
import type { SceneRequest } from './NewScene';
import { type Update, STORY_SETTINGS, addCharacter, addItem, focusLast, nextSpeaker, addChoice, canBecomeChoice, choiceTextFor, deletePassage, flowNote, lineToChoice, movePassage, renamePassage, setThen } from './projectOps';
import { BlockRow, LineToChoice } from './review/ContentBlocks';
import { ChoiceEditor } from './review/ChoiceEditor';
import { StorySettings } from './review/StorySettings';
import { FindReplace } from './review/FindReplace';
import { ActSetting } from './review/ActSetting';
import { ConversationSetting } from './review/ConversationSetting';
import { conversationMap, conversationOf, conversationsOf, passagesByConversation, type Link } from '../core/conversations';
import { conditionInWords, describeNeed } from '../core/gating';
import { actOf, passagesByAct, startActAt } from '../core/acts';
import { useFolded } from './useFolded';
import { useSinceImport } from './useSinceImport';
import { useDevTools } from './devTools';
import { askConfirm, askText } from './ask';
import { SceneOptions } from './SceneOptions';
import { READER_NOTE_PREFIX } from '../core/readerNotes';

/** Whether Passage settings is unfolded: remembered from passage to passage while the app is open. */
let passageSettingsOpen = false;

export function ReviewView({
  processed,
  selected,
  onSelect,
  update,
  dialogueOnly,
  onDialogueOnly,
  onKeepDraft,
  onRestoreDraft,
  onNewScene,
}: {
  processed: ProcessedStory;
  selected: string;
  onSelect: (id: string) => void;
  update: Update;
  dialogueOnly: boolean;
  onDialogueOnly: (on: boolean) => void;
  onKeepDraft: (label: string) => Promise<void>;
  onRestoreDraft: (id: number) => void;
  /** Opens the New scene form. */
  onNewScene: (r: SceneRequest) => void;
}) {
  const project = processed.project;
  const [filter, setFilter] = useState('');
  const [showSource, setShowSource] = useState(true);
  const [focusLine, setFocusLine] = useState<number | undefined>();
  // On a phone the contents list is a drawer, so the editor starts at the top of the screen.
  const [contentsOpen, setContentsOpen] = useState(false);
  const select = (id: string) => {
    setContentsOpen(false);
    onSelect(id);
  };
  const passage = project.passages.find((p) => p.id === selected);
  const pendingTotal = project.passages.reduce((n, p) => n + p.choices.filter((c) => c.review === 'pending').length, 0);

  const issuesByPassage = useMemo(() => {
    const m = new Map<string, { error: number; warning: number }>();
    for (const d of processed.diagnostics) {
      const pid = (d.details?.passageId as string) ?? (project.passages.some((p) => p.id === d.entityId) ? d.entityId : project.passages.find((p) => p.choices.some((c) => c.id === d.entityId))?.id);
      if (!pid) continue;
      const e = m.get(pid) ?? { error: 0, warning: 0 };
      if (d.severity === 'error') e.error++;
      if (d.severity === 'warning') e.warning++;
      m.set(pid, e);
    }
    return m;
  }, [processed.diagnostics, project.passages]);

  const visible = project.passages.filter((p) => !filter || `${p.title} ${p.id}`.toLowerCase().includes(filter.toLowerCase()));
  // Groups (conversations, else acts) fold here and on the story map alike (see foldGroups and useFolded).
  const groups = contentsGroups(project, visible);
  const foldable = groups.flatMap((g) => (g.foldId ? [g.foldId] : []));
  const [folded, setFolded] = useFolded(project.project.id);
  // Scenes that are new, or changed, since the script came in (marked in the contents).
  const since = useSinceImport(project);
  const sinceImport = new Map(since?.passages.map((p) => [p.id, p.status]));

  return (
    <div className={`view review-view ${showSource && passage?.source ? 'with-source' : ''}`}>
      {contentsOpen && <div className="contents-backdrop" onClick={() => setContentsOpen(false)} aria-hidden />}
      <aside className={`passage-list ${contentsOpen ? 'open' : ''}`} id="contents-drawer" onKeyDown={(e) => e.key === 'Escape' && setContentsOpen(false)}>
        <button className="btn tiny contents-close" onClick={() => setContentsOpen(false)}>
          ✕ Close contents
        </button>
        <button className={`story-entry ${selected === STORY_SETTINGS ? 'active' : ''}`} onClick={() => select(STORY_SETTINGS)}>
          <strong>Story settings</strong>
          <span className="muted small">
            {count(project.characters.length, 'character')} · {count(project.items.length, 'item')}
            <span className="dev-only"> · {count(project.variables.length, 'variable')}</span>
          </span>
        </button>
        {pendingTotal > 0 && (
          <div className="pending-bar">
            <span>
              <strong>{pendingTotal}</strong> proposed choice{pendingTotal > 1 ? 's' : ''} need review
            </span>
            <div className="row">
              <button className="btn tiny ok" onClick={() => update((d) => reviewAll(d, 'approved'))}>
                Approve all
              </button>
              <button className="btn tiny" onClick={() => update((d) => reviewAll(d, 'rejected'))}>
                Reject all
              </button>
            </div>
          </div>
        )}
        <input className="input small" placeholder="Filter scenes…" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter scenes" />
        <FindReplace project={project} update={update} onSelect={onSelect} />
        <div className="contents-bar">
          <h3 className="contents-head">Contents</h3>
          {foldable.length > 1 && (
            <span className="contents-fold">
              <button className="link small" onClick={() => setFolded(new Set([...folded, ...foldable]))} disabled={foldable.every((id) => folded.has(id))}>
                Fold all
              </button>
              <button className="link small" onClick={() => setFolded(new Set([...folded].filter((id) => !foldable.includes(id))))} disabled={!foldable.some((id) => folded.has(id))}>
                Unfold all
              </button>
            </span>
          )}
        </div>
        {groups.map((group) => {
        // A folded group shows only its heading (and the passage being edited, if it's in it); a filter shows everything.
        const shut = !!group.foldId && folded.has(group.foldId) && !filter;
        const shown = shut ? group.passages.filter((p) => p.id === selected) : group.passages;
        const toggle = () => {
          const next = new Set(folded);
          if (next.has(group.foldId!)) next.delete(group.foldId!);
          else next.add(group.foldId!);
          setFolded(next);
        };
        return (
        <div className={`act-group ${group.conversation ? 'conv-group' : group.foldId ? 'named-group' : ''} ${shut ? 'folded' : ''}`} key={group.key}>
        {group.foldId ? (
          <button className="group-head" aria-expanded={!shut} onClick={toggle} title={`${shut ? 'Unfold' : 'Fold'} ${group.conversation ? 'this conversation' : 'this group'} (also on the story map)`}>
            <span className="group-chevron" aria-hidden>
              {shut ? '▸' : '▾'}
            </span>
            <span className="group-head-text">
              <span className="conv-head-title">
                {group.conversation ? '💬 ' : ''}
                {group.conversation?.title ?? group.title}
                <span className="group-count"> · {group.passages.length}</span>
              </span>
              {group.conversation && <span className="conv-head-needs">{group.needs ? `needs ${group.needs}` : 'always open'}</span>}
            </span>
          </button>
        ) : group.title ? (
          <h4 className={`act-head ${group.muted ? 'muted' : ''}`} title={group.hint}>
            {group.title}
          </h4>
        ) : null}
        <ol className="passages">
          {shown.map((p) => {
            const issues = issuesByPassage.get(p.id);
            const pending = p.choices.filter((c) => c.review === 'pending').length;
            const fromReaders = p.content.filter((b) => b.type === 'note' && b.text.startsWith(READER_NOTE_PREFIX)).length;
            const node = processed.analysis.graph.nodes.find((n) => n.id === p.id);
            return (
              <li key={p.id}>
                <button className={`passage-item ${selected === p.id ? 'active' : ''}`} aria-current={selected === p.id ? 'true' : undefined} onClick={() => select(p.id)}>
                  <span className="toc-line">
                    <span className="passage-title">{p.title}</span>
                    <span className="toc-num">{project.passages.indexOf(p) + 1}</span>
                  </span>
                  <span className="passage-meta">
                    {selected === p.id && <span className="mono muted small dev-only">{p.id}</span>}
                    {project.project.startPassage === p.id && (
                      <Badge tone="accent" title="The story starts here">
                        start
                      </Badge>
                    )}
                    {project.conversations?.some((c) => c.id === p.id) && (
                      <Badge tone="accent" title="The conversation starts here: the player picks it from the world while it's open">
                        first scene
                      </Badge>
                    )}
                    {node?.isEnding && (
                      <Badge tone="ok" title="The story can end here">
                        ending
                      </Badge>
                    )}
                    {node && !node.reachable && (
                      <Badge tone="warning" title="No choice or path leads here from the start yet">
                        unreachable
                      </Badge>
                    )}
                    {pending > 0 && (
                      <Badge tone="review" title="Suggested choices here are waiting for you to approve or reject them">
                        {pending} to review
                      </Badge>
                    )}
                    {sinceImport.get(p.id) === 'added' && (
                      <Badge tone="accent" title="Not in the script you brought in. Export → Your script says what changed.">
                        new
                      </Badge>
                    )}
                    {sinceImport.get(p.id) === 'changed' && (
                      <Badge tone="accent" title="Different from the script you brought in. Export → Your script says what changed.">
                        edited
                      </Badge>
                    )}
                    {fromReaders > 0 && (
                      <Badge tone="accent" title="Notes readers left on this scene (brought in from Export → Share for feedback)">
                        ✎ {fromReaders} from {fromReaders === 1 ? 'a reader' : 'readers'}
                      </Badge>
                    )}
                    {issues?.error ? <Badge tone="error">{issues.error} error</Badge> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        </div>
        );
        })}
        {/* Grouping only helps once there's a list to tidy. */}
        {!conversationsOf(project).length && project.passages.length > 3 && passage && actFirst(project, passage) !== passage.id && (
          <button
            className="btn small"
            title="Start a new group at the scene you're editing: it and the ones after it (up to the next group) can then be folded, here and on the story map. It's an act: the story plays the same."
            onClick={async () => {
              const title = await askText('What is this group called?', passage.title, { ok: 'Make the group' });
              if (title?.trim()) update((d) => void startActAt(d, passage.id, title.trim()));
            }}
          >
            Group from here…
          </button>
        )}
        {!groups.some((g) => g.foldId) && project.passages.length > 8 && (
          <p className="muted small contents-hint">Long list? Pick a scene and use <em>Group from here</em> to fold the scenes from there into a named group.</p>
        )}
        <button
          className="btn small"
          title="Add a scene: after the one you’re editing, as a new choice in it, or on its own"
          onClick={() => {
            setContentsOpen(false);
            onNewScene(passage ? { from: passage.id } : {});
          }}
        >
          + New scene
        </button>
      </aside>

      <main className="passage-editor">
        <button className="btn small contents-open" aria-expanded={contentsOpen} aria-controls="contents-drawer" onClick={() => setContentsOpen(true)}>
          ☰ Contents · {selected === STORY_SETTINGS ? 'Story settings' : passage ? `${project.passages.indexOf(passage) + 1} of ${project.passages.length}: ${passage.title}` : `${project.passages.length} passages`}
        </button>
        {selected === STORY_SETTINGS ? (
          <StorySettings project={project} update={update} onKeepDraft={onKeepDraft} onRestoreDraft={onRestoreDraft} />
        ) : passage ? (
          <PassageEditor
            key={passage.id}
            passage={passage}
            processed={processed}
            update={update}
            onSelect={onSelect}
            onFocusLine={(l) => {
              setFocusLine(l);
              setShowSource(true);
            }}
            showSource={showSource}
            toggleSource={() => setShowSource(!showSource)}
            dialogueOnly={dialogueOnly}
            onDialogueOnly={onDialogueOnly}
            onNewScene={onNewScene}
          />
        ) : (
          <p className="muted">Pick a scene from the contents.</p>
        )}
        <details className="review-key small">
          <summary>What do the labels mean?</summary>
          <dl>
            <dt className="dev-only">source</dt>
            <dd className="dev-only">Taken word for word from your script.</dd>
            <dt className="dev-only">from your script</dt>
            <dd className="dev-only">From your script, reshaped to fit a game (a line became a choice, say).</dd>
            <dt className="dev-only">generated</dt>
            <dd className="dev-only">Suggested by Pen to Ink; not in your script.</dd>
            <dt className="dev-only">edited</dt>
            <dd className="dev-only">You added or changed it here.</dd>
            <dt>pending</dt>
            <dd>A suggestion waiting for your OK. It’s left out of Playtest and the export until you approve it.</dd>
            <dt>condition (if …)</dt>
            <dd>The choice only appears when this is true, e.g. the player has the key.</dd>
            <dt>change (then …)</dt>
            <dd>What happens when the choice is picked, e.g. the player gets or loses an item.</dd>
            <dt>once only</dt>
            <dd>The choice disappears after it has been picked once.</dd>
            <dt>forced</dt>
            <dd>Once its condition is true (e.g. the player has the key), it’s the only choice here: the player has to take it.</dd>
          </dl>
        </details>
      </main>

      {showSource && passage?.source && <SourcePane project={project} passage={passage} focusLine={focusLine} />}
    </div>
  );
}

/**
 * At the top of a passage in a conversation: which one, what opens it and what it gives, so the passage's place in the
 * story is clear without opening Passage settings (where it's changed).
 */
function ConversationBanner({ project, passage, onSelect, onChange }: { project: StoryProject; passage: Passage; onSelect: (id: string) => void; onChange: () => void }) {
  const conv = conversationOf(project, passage);
  const node = useMemo(() => (conv ? conversationMap(project).nodes.find((n) => n.id === conv.id) : undefined), [project, conv]);
  if (!conv) return null;
  const starts = conv.id === passage.id;
  const name = (l: Link) => {
    if (l.kind === 'variable') return project.variables.find((v) => v.id === l.id)?.stat ?? l.id;
    const it = project.items.find((i) => i.id === l.id);
    return it?.clue ? `“${it.displayName}”` : (it?.displayName ?? l.id);
  };
  const gives = (node?.gives ?? []).filter((l) => l.kind !== 'passage');
  return (
    <section className="conv-banner" aria-label={`Conversation: ${conv.title}`}>
      <div className="conv-banner-head">
        <span className="conv-banner-title">
          💬 <strong>{conv.title}</strong>
          <span className="muted small">{starts ? ' · the conversation starts here' : ' · a scene of this conversation'}</span>
        </span>
        <span className="spacer" />
        {!starts && (
          <button className="btn tiny" onClick={() => onSelect(conv.id)}>
            Go to its start
          </button>
        )}
        <button className="btn tiny" onClick={onChange}>
          Change…
        </button>
      </div>
      <dl className="conv-banner-facts">
        <dt>Opens</dt>
        <dd>
          {conv.opens.length ? (
            conv.opens.map((c, i) => (
              <span key={i} className="chip cond">
                {conditionInWords(c, project)}
              </span>
            ))
          ) : (
            <span className="muted">always</span>
          )}
          {node?.round === null && <span className="chip warn-chip">can never open: see Things to check</span>}
        </dd>
        {gives.length > 0 && (
          <>
            <dt>Gives</dt>
            <dd>
              {gives.map((l) => (
                <span key={`${l.kind}:${l.id}`} className="chip effect">
                  {name(l)}
                </span>
              ))}
            </dd>
          </>
        )}
        {node?.ends && (
          <>
            <dt>Ends</dt>
            <dd className="muted">the story (a finale)</dd>
          </>
        )}
      </dl>
    </section>
  );
}

/** The first passage of the act a passage is in (a new group can't start where one already does). */
/** "1 item", "2 items". */
function count(n: number, one: string): string {
  return `${n} ${one}${n === 1 ? '' : 's'}`;
}

function actFirst(project: StoryProject, passage: Passage): string | undefined {
  if (!passage.act) return undefined;
  return project.passages.find((p) => p.act === passage.act)?.id;
}

/** The contents list's groups: by conversation when the story has any, else by act (else one group with no heading). */
function contentsGroups(
  project: StoryProject,
  visible: Passage[],
): { key: string; foldId?: string; title?: string; hint?: string; muted?: boolean; conversation?: Conversation; needs?: string; passages: Passage[] }[] {
  if (conversationsOf(project).length) {
    const groups = passagesByConversation(project, visible).filter((g) => g.passages.length);
    return groups.map((g) =>
      g.conversation
        ? { key: `c:${g.conversation.id}`, foldId: g.conversation.id, conversation: g.conversation, needs: g.conversation.opens.map((c) => describeNeed(c, project)).join(' and '), passages: g.passages }
        : { key: 'c:', title: 'Outside conversations', hint: 'An opening, a finale, or passages the conversations lead to', muted: true, passages: g.passages },
    );
  }
  return passagesByAct(project, visible).map((g) => ({
    key: `a:${g.act?.id ?? ''}`,
    ...(g.act ? { foldId: g.act.id, title: g.act.title, hint: `Act ${g.act.id}` } : visible.some((p) => p.act) ? { title: 'Not in an act', muted: true } : {}),
    passages: g.passages,
  }));
}

function SourcePane({ project, passage, focusLine }: { project: StoryProject; passage: Passage; focusLine?: number }) {
  const doc = project.sources.find((s) => s.id === passage.source?.documentId);
  const ref = useRef<HTMLDivElement>(null);
  const start = passage.source?.line ?? 0;
  const next = project.passages
    .filter((p) => p.source?.documentId === doc?.id && (p.source?.line ?? 0) > start)
    .map((p) => p.source!.line)
    .sort((a, b) => a - b)[0];
  const end = next ? next - 1 : Infinity;
  useEffect(() => {
    const el = ref.current?.querySelector(`[data-line="${focusLine ?? start}"]`);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [start, focusLine]);
  if (!doc) return null;
  return (
    <aside className="source-pane">
      <div className="pane-head">
        <span className="mono small">{doc.fileName}</span>
        <span className="muted small">original, read-only</span>
      </div>
      <div className="source-lines mono" ref={ref} tabIndex={0} role="region" aria-label="Original script, with the lines for this scene highlighted">
        {doc.text.split('\n').map((l, i) => {
          const n = i + 1;
          const inRange = n >= start && n <= end;
          return (
            <div key={i} data-line={n} className={`src-line ${inRange ? 'in' : ''} ${n === focusLine ? 'focus' : ''}`}>
              <span className="ln">{n}</span>
              <span className="lt">{l || ' '}</span>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function PassageEditor({
  passage,
  processed,
  update,
  onSelect,
  onFocusLine,
  showSource,
  toggleSource,
  dialogueOnly,
  onDialogueOnly,
  onNewScene,
}: {
  passage: Passage;
  processed: ProcessedStory;
  update: Update;
  onSelect: (id: string) => void;
  onFocusLine: (line: number) => void;
  showSource: boolean;
  toggleSource: () => void;
  dialogueOnly: boolean;
  onDialogueOnly: (on: boolean) => void;
  onNewScene: (r: SceneRequest) => void;
}) {
  const project = processed.project;
  const [idDraft, setIdDraft] = useState(passage.id);
  const [idError, setIdError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(passageSettingsOpen);
  /** The line being turned into a choice, and what the last one became (for the note under Choices). */
  const [choiceFrom, setChoiceFrom] = useState<number | null>(null);
  const [madeChoice, setMadeChoice] = useState('');
  /**
   * The line just added (its index), which takes the typing cursor; `n` counts the requests, so adding a line where the
   * last one went still moves the cursor there.
   */
  const [newLine, setNewLineState] = useState<{ at: number; n: number } | null>(null);
  const setNewLine = (at: number | null) => setNewLineState((prev) => (at === null ? null : { at, n: (prev?.n ?? 0) + 1 }));
  const pid = passage.id;
  useEffect(() => {
    setChoiceFrom(null);
    setMadeChoice('');
    setNewLine(null);
  }, [pid]);
  const edit = (fn: (p: Passage, d: StoryProject) => void, group?: string) =>
    update((d) => {
      const p = d.passages.find((x) => x.id === pid);
      if (p) fn(p, d);
    }, group);
  const diags = processed.diagnostics.filter(
    (d) => d.entityId === pid || d.details?.passageId === pid || passage.choices.some((c) => c.id === d.entityId),
  );
  const isStart = project.project.startPassage === pid;
  const dev = useDevTools();
  const activeChoices = passage.choices.filter((c) => c.review === 'approved');

  return (
    <div className="editor">
      <header className="editor-head">
        <input className="title-input" value={passage.title} onChange={(e) => edit((p) => ((p.title = e.target.value), (p.origin = p.origin === 'source' ? 'user_authored' : p.origin)), `title:${pid}`)} aria-label="Scene title" />
        <div className="row wrap">
          <ProvenanceBadge origin={passage.origin} />
          {passage.sceneHeading && <span className="mono muted small">{passage.sceneHeading}</span>}
          <span className="spacer" />
          <button
            className={`btn tiny ${dialogueOnly ? 'ok' : ''}`}
            aria-pressed={dialogueOnly}
            title={dialogueOnly ? 'Showing only what characters say. Click to show everything (D)' : 'Show only what characters say (D)'}
            onClick={() => onDialogueOnly(!dialogueOnly)}
          >
            {dialogueOnly ? '✓ ' : ''}Dialogue only
          </button>
          {passage.source && (
            <button className="btn tiny source-toggle" onClick={toggleSource}>
              {showSource ? 'Hide source' : 'Show source'}
            </button>
          )}
        </div>
      </header>

      {diags.length > 0 && (
        <ul className="inline-diags">
          {diags.map((d, i) => (
            <li key={i}>
              <SeverityIcon severity={d.severity} /> {friendly(d).title}
              {friendly(d).detail && <span className="muted small"> — {d.message}</span>}
            </li>
          ))}
        </ul>
      )}

      <ConversationBanner
        project={project}
        passage={passage}
        onSelect={onSelect}
        onChange={() => {
          passageSettingsOpen = true;
          setSettingsOpen(true);
          requestAnimationFrame(() => document.querySelector('.conversation-setting')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
        }}
      />

      {/* Everything about the passage that isn't its words: folded away, so the story text comes first. */}
      <details
        className="passage-settings"
        open={settingsOpen}
        onToggle={(e) => {
          passageSettingsOpen = (e.target as HTMLDetailsElement).open;
          setSettingsOpen(passageSettingsOpen);
        }}
      >
        <summary>
          <span className="passage-settings-title">Scene settings</span>
          <span className="muted small">
            {[passage.image ? '🖼 has a picture' : 'picture', actOf(project, passage) ? `🎭 ${actOf(project, passage)!.title}` : 'act', conversationOf(project, passage) ? `💬 ${conversationOf(project, passage)!.title}` : 'conversation', passage.cutscene ? '🎬 plays as a cutscene' : 'cutscene', isStart ? 'the story starts here' : 'start', 'order', ...(dev ? ['id'] : []), 'delete'].join(' · ')}
          </span>
        </summary>
        <div className="row wrap passage-settings-row">
            <label className="id-field dev-only">
              <span className="muted small" title="The name choices and the game use for this passage. Changing it updates every choice that leads here.">id (for developers)</span>
              <input
                className={`input mono small ${idError ? 'invalid' : ''}`}
                value={idDraft}
                onChange={(e) => setIdDraft(e.target.value)}
                onBlur={() => {
                  if (idDraft === pid) return setIdError('');
                  let err: string | null = null;
                  update((d) => {
                    err = renamePassage(d, pid, idDraft);
                  });
                  if (err) setIdError(err);
                  else onSelect(idDraft);
                }}
              />
            </label>
            <button className="icon" title="Move up in the contents" aria-label="Move scene up" disabled={project.passages[0]?.id === pid} onClick={() => update((d) => movePassage(d, pid, -1))}>
              ↑
            </button>
            <button className="icon" title="Move down in the contents" aria-label="Move passage down" disabled={project.passages[project.passages.length - 1]?.id === pid} onClick={() => update((d) => movePassage(d, pid, 1))}>
              ↓
            </button>
            <button className="btn tiny" disabled={isStart} onClick={() => update((d) => (d.project.startPassage = pid))}>
              {isStart ? 'Start scene' : 'Make start'}
            </button>
            <button
              className="btn tiny danger"
              onClick={async () => {
                if (!(await askConfirm(`Delete the scene “${passage.title}”? Choices that lead here will be listed under Things to check. (Undo brings it back.)`, { ok: 'Delete the scene', danger: true }))) return;
                update((d) => deletePassage(d, pid));
                onSelect(project.passages.find((p) => p.id !== pid)?.id ?? STORY_SETTINGS);
              }}
            >
              Delete
            </button>
        </div>
        {idError && <p className="error-text small">{idError}</p>}
        <ScenePicture passage={passage} update={update} />

        <ActSetting project={project} passage={passage} update={update} />

        <ConversationSetting project={project} passage={passage} update={update} />

        <div className="cutscene-setting">
          <label>
            <input type="checkbox" checked={!!passage.cutscene} onChange={(e) => edit((p) => (e.target.checked ? (p.cutscene = true) : delete p.cutscene))} />{' '}
            <strong>🎬 Cutscene</strong>
          </label>
          <span className="muted small">
            {passage.cutscene
              ? `Players see only its dialogue${passage.content.some((b) => b.type === 'action' || b.type === 'transition') || passage.sceneHeading ? ' (narration, transitions and the scene heading are left out)' : ''}, one line at a time, going on by itself; they can skip it.${passage.choices.length ? ' Its choices come once it’s over.' : ''}`
              : 'Play this scene as a cutscene: only the dialogue, one line at a time, going on by itself.'}
          </span>
        </div>
      </details>

      <section className="blocks">
        <h3>Content</h3>
        {passage.content.length === 0 && <p className="muted small">Nothing here yet. Add a line below.</p>}
        {dialogueOnly && passage.content.some((b) => b.type !== 'dialogue' && b.type !== 'pause') && (
          <p className="muted small dialogue-only-note">
            Showing dialogue only — {passage.content.filter((b) => b.type !== 'dialogue' && b.type !== 'pause').length} other block(s) hidden.{' '}
            <button className="link small" onClick={() => onDialogueOnly(false)}>
              Show everything
            </button>
          </p>
        )}
        {passage.content.map((b, i) => (dialogueOnly && b.type !== 'dialogue' && b.type !== 'pause' ? null : (
          <div key={i} className={choiceFrom === i ? 'block-turning' : undefined}>
          <BlockRow
            block={b}
            project={project}
            onFocusLine={onFocusLine}
            onCueSound={(tag, audio) => update((d) => setCueSound(d, tag, audio))}
            onChange={(nb) => edit((p) => (p.content[i] = nb), `block:${pid}:${i}`)}
            onDelete={() => (setChoiceFrom(null), edit((p) => p.content.splice(i, 1)))}
            onMove={(dir) =>
              edit((p) => {
                const j = i + dir;
                if (j < 0 || j >= p.content.length) return;
                [p.content[i], p.content[j]] = [p.content[j], p.content[i]];
              })
            }
            onToChoice={canBecomeChoice(b) ? () => (setChoiceFrom(choiceFrom === i ? null : i), setMadeChoice('')) : undefined}
            focusText={newLine?.at === i ? newLine.n : 0}
            onAddBelow={
              b.type === 'dialogue' || b.type === 'action' || b.type === 'transition'
                ? () => {
                    update((d) => {
                      const ps = d.passages.find((x) => x.id === pid)!;
                      if (b.type === 'dialogue') {
                        const who = nextSpeaker(ps, i, d.characters.map((c) => c.id)) ?? b.speakerId;
                        ps.content.splice(i + 1, 0, { type: 'dialogue', speakerId: who, text: '', origin: 'user_authored' });
                      } else ps.content.splice(i + 1, 0, { type: 'action', text: '', origin: 'user_authored' });
                    });
                    setNewLine(i + 1);
                  }
                : undefined
            }
            onNewSpeaker={
              b.type === 'dialogue'
                ? (name) =>
                    update((d) => {
                      const id = addCharacter(d, name);
                      const line = d.passages.find((x) => x.id === pid)!.content[i];
                      if (line?.type === 'dialogue') line.speakerId = id;
                    })
                : undefined
            }
          />
          {choiceFrom === i && 'text' in b && (
            <LineToChoice
              passage={passage}
              project={project}
              index={i}
              text={b.text}
              onCancel={() => setChoiceFrom(null)}
              onMake={(text, to) => {
                let error: string | null = null;
                update((d) => {
                  const result = lineToChoice(d, pid, i, text, to);
                  if ('error' in result) error = result.error;
                });
                if (error) return error;
                setChoiceFrom(null);
                setMadeChoice(text);
                return null;
              }}
            />
          )}
          </div>
        )))}
        <div className="row add-bar" role="group" aria-label="Add to this scene">
          <span className="add-bar-label">Add</span>
          <button
            className="btn tiny"
            title="A line of narration at the end of the scene (to add one between lines, use + on the line above)"
            onClick={() => {
              setNewLine(passage.content.length);
              edit((p) => p.content.push({ type: 'action', text: '', origin: 'user_authored' }));
            }}
          >
            + Narration
          </button>
          <button
            className="btn tiny"
            title="A line of dialogue at the end of the scene, by whoever is likely to speak next (to add one between lines, use + on the line above)"
            onClick={async () => {
              // No characters yet: ask who speaks first (outside the change itself, which may be run more than once).
              const name = project.characters.length ? undefined : await askText('Who says it? (a character’s name)', 'NARRATOR', { ok: 'Add the line' });
              if (name === null) return;
              update((d) => {
                if (!d.characters.length) addCharacter(d, name?.trim() || 'NARRATOR');
                const ps = d.passages.find((x) => x.id === pid)!;
                const who = nextSpeaker(ps, ps.content.length - 1, d.characters.map((c) => c.id)) ?? d.characters[0].id;
                ps.content.push({ type: 'dialogue', speakerId: who, text: '', origin: 'user_authored' });
              });
              setNewLine(passage.content.length);
            }}
          >
            + Dialogue
          </button>
          <button
            className="btn tiny"
            title="Something changes here: the reader gets or loses an item, or a value goes up or down"
            onClick={async () => {
              // A story with nothing to give yet: ask what the reader gets, and make it.
              const name = !project.items.length && !project.variables.length ? (await askText('What does the reader get here?', '', { placeholder: 'For example: a lantern', ok: 'Add it' }))?.trim() : undefined;
              if (!project.items.length && !project.variables.length && !name) return;
              edit((p, d) =>
                p.content.push({
                  type: 'effect',
                  effect: name
                    ? { type: 'give_item', itemId: addItem(d, name) }
                    : d.items.length
                      ? { type: 'give_item', itemId: d.items[0].id }
                      : { type: 'set_var', variableId: d.variables[0].id, value: d.variables[0].initial },
                  origin: 'user_authored',
                  review: 'approved',
                }),
              );
            }}
          >
            + Change
          </button>
          <button
            className="btn tiny"
            title="The reader clicks Continue before reading on. Move it up between two lines to place it."
            onClick={() => edit((p) => p.content.push({ type: 'pause', origin: 'user_authored' }))}
          >
            + Pause
          </button>
          <button
            className="btn tiny dev-only"
            title="The dialogue stops here and the game plays (a fight, exploring, a puzzle) until it resumes the story. Name it so the game knows which exit this is."
            onClick={() => edit((p) => p.content.push({ type: 'exit', name: `exit_${p.content.filter((b) => b.type === 'exit').length + 1}`, origin: 'user_authored' }))}
          >
            + Exit to game
          </button>
          <button
            className="btn tiny dev-only"
            title="A cue for the game here: music, a sound, a camera shake. Readers don’t see it; in Unity it plays without code."
            onClick={() => edit((p) => p.content.push({ type: 'cue', name: 'music', origin: 'user_authored' }))}
          >
            + Cue
          </button>
        </div>
      </section>

      <section className="flow">
        <h3>Choices</h3>
        {passage.choices.length === 0 && <p className="muted small">No choices — {passage.isEnding || passage.divert === 'END' ? 'the story ends after this scene' : passage.divert ? 'the story goes straight on' : 'nothing comes after this scene yet'}. To branch, press ⑂ beside a line above to turn it into a choice.</p>}
        {madeChoice && (
          <p className="made-choice small" role="status">
            ⑂ “{choiceTextFor(madeChoice)}” is now a choice.{' '}
            {activeChoices.length < 2 ? 'Add another choice (or turn another line into one) to give the player a real decision.' : 'Check where each one leads below.'}
          </p>
        )}
        {passage.choices.map((c, i) => (
          <ChoiceEditor
            key={c.id}
            choice={c}
            project={project}
            onChange={(fn) =>
              edit((p) => {
                fn(p.choices[i]);
                if (p.choices[i].origin === 'source') p.choices[i].origin = 'user_authored';
              }, `choice:${c.id}`)
            }
            onReview={(status) => edit((p) => (p.choices[i].review = status))}
            onNewItem={(name, as) =>
              update((d) => {
                const id = addItem(d, name);
                const ch = d.passages.find((x) => x.id === pid)!.choices[i];
                if (as === 'condition') ch.conditions.push({ type: 'has_item', itemId: id });
                else ch.effects.push({ type: 'give_item', itemId: id });
              })
            }
            onDelete={() => edit((p) => p.choices.splice(i, 1))}
            onGo={() => c.target !== 'END' && c.target !== 'LEAVE' && onSelect(c.target)}
            onNewTarget={() =>
              onNewScene({
                title: c.text,
                purpose: `The choice “${c.text}” in “${passage.title}” will lead to it.`,
                retarget: { passageId: pid, choiceId: c.id },
                then: passage.choices.length === 1 && passage.divert ? passage.divert : undefined,
              })
            }
          />
        ))}
        <button
          className="btn tiny"
          onClick={() => {
            update((d) => addChoice(d, pid));
            focusLast('.flow .choice .choice-text', true);
          }}
        >
          + Add choice
        </button>

        <div className="then">
          <label>
            <span className="muted small">{activeChoices.length ? 'If none of its choices can be picked' : 'After this scene'}</span>
            <select
              className="input small"
              value={passage.divert ? passage.divert : passage.isEnding ? '__end' : '__none'}
              onChange={(e) =>
                e.target.value === '__new'
                  ? onNewScene({
                      purpose: activeChoices.length ? `“${passage.title}” will go on to it when none of its choices can be taken.` : `“${passage.title}” will go on into it.`,
                      retarget: { passageId: pid },
                      then: activeChoices.length ? undefined : (passage.divert ?? (passage.isEnding ? 'END' : undefined)),
                    })
                  : edit((p) => setThen(p, e.target.value))
              }
            >
              <option value="__end">End the story here</option>
              {(project.conversations?.length || passage.divert === 'LEAVE') && <option value="LEAVE">Back to the world (the conversation ends)</option>}
              <option value="__none">{activeChoices.some((c) => !c.conditions.length && !c.once) ? '— nothing (not needed: a choice is always open) —' : '— nothing (player may get stuck) —'}</option>
              <option value="__new">+ A new scene…</option>
              <SceneOptions project={project} exclude={pid} heading="Go on to…" />
            </select>
          </label>
          {passage.divert && passage.divert !== 'END' && passage.divert !== 'LEAVE' && (
            <button className="btn tiny" onClick={() => onSelect(passage.divert!)}>
              Go →
            </button>
          )}
        </div>
        {flowNote(passage) && <p className="muted small flow-note">{flowNote(passage)}</p>}
      </section>
    </div>
  );
}
