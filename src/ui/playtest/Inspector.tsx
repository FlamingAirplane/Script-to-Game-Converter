import type { ProcessedStory } from '../../core/pipeline';
import type { SceneRequest } from '../NewScene';
import { SmokeReport } from './SmokeReport';

/** The side panel: where the story is, the variables to toggle, the save slot and the automated playthroughs. */
export function Inspector({
  processed,
  where,
  ended,
  onOpen,
  onNewScene,
  varNames,
  vars,
  setVar,
  notice,
  hasSlot,
  onSave,
  onLoad,
}: {
  processed: ProcessedStory;
  where: string;
  ended: boolean;
  onOpen: (id: string) => void;
  onNewScene?: (r: SceneRequest) => void;
  varNames: string[];
  vars: Record<string, unknown>;
  setVar: (name: string, value: boolean | number | string) => void;
  notice: string;
  hasSlot: boolean;
  onSave: () => void;
  onLoad: () => void;
}) {
  return (
    // A writer sees only what the reader has; with nothing of the kind in the story, the panel steps aside.
    <aside
      className={`inspector ${processed.project.items.length || processed.generated.info.stats.length || processed.generated.info.journal.length ? '' : 'writer-empty'}`}
    >
      <section className="writer-only">
        <h3>What the reader has</h3>
        {(() => {
          const held = processed.project.items.filter((i) => !i.clue && vars[`has_${i.id}`] === true);
          return held.length ? (
            <ul className="journal">
              {held.map((i) => (
                <li key={i.id} className="small">
                  {i.displayName}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">{processed.project.items.some((i) => !i.clue) ? 'Nothing yet.' : 'This story has no items.'}</p>
          );
        })()}
        {where && onNewScene && processed.project.passages.some((p) => p.id === where) && (
          <button className="btn tiny" onClick={() => onNewScene({ from: where })} title="Add a scene after the one being read, or as a new choice in it">
            + New scene after this one
          </button>
        )}
      </section>
      <section className="dev-only">
        <h3>Position</h3>
        {where ? (
          <>
            <button className="link mono" onClick={() => onOpen(where)}>
              {where}
            </button>
            {onNewScene && processed.project.passages.some((p) => p.id === where) && (
              <button className="btn tiny" onClick={() => onNewScene({ from: where })} title="Add a scene after this one, or as a new choice in it">
                + New scene after it
              </button>
            )}
          </>
        ) : (
          <span className="muted small">{ended ? 'ended' : '—'}</span>
        )}
      </section>
      <section className="dev-only">
        <h3>State</h3>
        <p className="muted small">Toggle items to simulate the host game's inventory.</p>
        {varNames.length === 0 && <p className="muted small">This story declares no variables.</p>}
        <ul className="vars">
          {varNames.map((n) => (
            <li key={n}>
              <span className="mono small">{n}</span>
              {typeof vars[n] === 'boolean' ? (
                <input type="checkbox" aria-label={n} checked={vars[n] as boolean} onChange={(e) => setVar(n, e.target.checked)} />
              ) : typeof vars[n] === 'number' ? (
                <input className="input tiny-num" type="number" aria-label={n} value={vars[n] as number} onChange={(e) => setVar(n, parseInt(e.target.value || '0', 10) || 0)} />
              ) : (
                <span className="mono small">{JSON.stringify(vars[n])}</span>
              )}
            </li>
          ))}
        </ul>
        {notice && <p className="muted small">{notice}</p>}
      </section>
      {processed.generated.info.stats.length > 0 && (
        <section>
          <h3>Stats</h3>
          <p className="muted small">
            What the player sees as they play.<span className="dev-only"> (@stat) Change one under State to try a check.</span>
          </p>
          <ul className="vars">
            {processed.generated.info.stats.map((st) => (
              <li key={st.variable}>
                <span className="small">{st.label}</span>
                <strong className="mono small">{String(vars[st.variable] ?? '')}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
      {processed.generated.info.journal.length > 0 && (
        <section>
          <h3>Journal</h3>
          <p className="muted small">
            What the player has found out so far.<span className="dev-only"> (@learn) Tick one under State to pretend they know it.</span>
          </p>
          {processed.generated.info.journal.some((j) => vars[j.variable] === true) ? (
            <ul className="journal">
              {processed.generated.info.journal
                .filter((j) => vars[j.variable] === true)
                .map((j) => (
                  <li key={j.variable} className="small">
                    {j.text}
                  </li>
                ))}
            </ul>
          ) : (
            <p className="muted small">Nothing yet.</p>
          )}
        </section>
      )}
      <section className="dev-only">
        <h3>Save slot</h3>
        <div className="row">
          <button className="btn tiny" onClick={onSave}>
            Save
          </button>
          <button className="btn tiny" disabled={!hasSlot} onClick={onLoad}>
            Load
          </button>
        </div>
        <p className="muted small">Edit the story and try loading: a save from another version replays its choices in the new version, as readers' saves do.</p>
      </section>
      <div className="dev-only">
        <SmokeReport processed={processed} onOpen={onOpen} />
      </div>
    </aside>
  );
}
