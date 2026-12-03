import { useMemo } from 'react';
import { conversationMap, conversationsOf, type Link } from '../../core/conversations';
import { describeNeed } from '../../core/gating';
import type { StoryProject } from '../../core/isr';

// Graph → Conversations: the conversations as cards, in the order they can open (each column opens once the ones before
// it have given what it needs), with arrows for what connects them: the item, clue or value one gives and the next needs.
// What can never open, in any order, stands apart (see conversationMap in core/conversations.ts).

const W = 230;
const GAP_X = 90;
const GAP_Y = 26;
const PAD = 24;
const HEAD = 30;

/** A card's height: its title, then a line for when it opens and one per thing it gives. */
const heightOf = (lines: number) => 52 + lines * 18;

export function ConversationMap({ project, onOpen }: { project: StoryProject; onOpen: (id: string) => void }) {
  const map = useMemo(() => conversationMap(project), [project]);
  const opens = useMemo(() => new Map(conversationsOf(project).map((c) => [c.id, c.opens])), [project]);
  // A link named by its kind: a scene and an item can share an id ("card"), so never look one up as the other.
  const name = (l: Link) => {
    if (l.kind === 'variable') return project.variables.find((v) => v.id === l.id)?.stat ?? l.id;
    if (l.kind === 'passage') return `a visit to “${project.passages.find((x) => x.id === l.id)?.title ?? l.id}”`;
    const it = project.items.find((i) => i.id === l.id);
    return it?.clue ? `“${it.displayName}”` : (it?.displayName ?? l.id);
  };
  // What a card lists as given: its items, clues and values, and a visit to one of its scenes only when another
  // conversation needs that visit ("seen"); every conversation "gives" visits to all its scenes, which would be noise.
  const needed = new Set(map.nodes.flatMap((n) => n.needs.filter((l) => l.kind === 'passage').map((l) => l.id)));
  const shown = (gives: Link[]) => gives.filter((l) => l.kind !== 'passage' || needed.has(l.id));

  // Columns: the opening (if it gives anything a conversation needs), then one per round, then the ones that never open.
  const rounds = [...new Set(map.nodes.flatMap((n) => (n.round === null ? [] : [n.round])))].sort((a, b) => a - b);
  const columns: { label: string; ids: string[] }[] = [];
  const opening = map.edges.some((e) => e.from === '');
  if (opening) columns.push({ label: 'Before', ids: [''] });
  rounds.forEach((r, i) => columns.push({ label: i === 0 ? 'Open from the start' : `Then`, ids: map.nodes.filter((n) => n.round === r).map((n) => n.id) }));
  const never = map.nodes.filter((n) => n.round === null);
  if (never.length) columns.push({ label: 'Never opens', ids: never.map((n) => n.id) });

  const lines = (id: string) => {
    if (id === '') return map.opening.length;
    const n = map.nodes.find((x) => x.id === id)!;
    return 1 + shown(n.gives).length + (n.ends ? 1 : 0);
  };
  const pos = new Map<string, { x: number; y: number; h: number }>();
  columns.forEach((col, ci) => {
    let y = PAD + HEAD;
    for (const id of col.ids) {
      const h = heightOf(lines(id));
      pos.set(id, { x: PAD + ci * (W + GAP_X), y, h });
      y += h + GAP_Y;
    }
  });
  const width = PAD * 2 + columns.length * W + Math.max(0, columns.length - 1) * GAP_X;
  const height = Math.max(200, ...[...pos.values()].map((p) => p.y + p.h + PAD));

  if (!map.nodes.length)
    return (
      <div className="conversation-map empty">
        <p className="muted">
          This story has no conversations. Start one with <code>@conversation id Title</code> in the script, or with <em>💬 Conversation</em> in a scene’s
          settings in Review.
        </p>
      </div>
    );

  return (
    <div className="conversation-map" role="region" aria-label="The conversations, in the order they can open, and what connects them">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <marker id="conv-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="conv-arrowhead" />
          </marker>
        </defs>
        {columns.map((col, ci) => (
          <text
            key={ci}
            x={PAD + ci * (W + GAP_X) + W / 2}
            y={PAD + 12}
            className={`conv-col ${col.label === 'Never opens' ? 'never' : ''}`}
            textAnchor="middle"
          >
            {col.label}
          </text>
        ))}
        {map.edges.map((e, i) => {
          const a = pos.get(e.from);
          const b = pos.get(e.to);
          if (!a || !b) return null;
          const back = b.x <= a.x;
          const x1 = back ? a.x : a.x + W;
          const y1 = a.y + a.h / 2;
          const x2 = back ? b.x + W : b.x;
          const y2 = b.y + b.h / 2;
          const mx = (x1 + x2) / 2;
          const d = back ? `M${x1},${y1} C${x1 - 60},${y1} ${x2 + 60},${y2} ${x2},${y2}` : `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
          const label = name(e.link);
          return (
            <g key={i} className={`conv-edge ${pos.get(e.to) && map.nodes.find((n) => n.id === e.to)?.round === null ? 'blocked' : ''}`}>
              <path d={d} markerEnd="url(#conv-arrow)" />
              <text x={mx} y={(y1 + y2) / 2 - 6} textAnchor="middle" className="conv-edge-label">
                {label.length > 30 ? `${label.slice(0, 29)}…` : label}
                <title>{label}</title>
              </text>
            </g>
          );
        })}
        {[...pos.entries()].map(([id, p]) => {
          if (id === '')
            return (
              <g key="opening" className="conv-node opening" transform={`translate(${p.x},${p.y})`}>
                <rect width={W} height={p.h} rx={6} />
                <text x={12} y={22} className="conv-title">
                  The opening
                </text>
                {map.opening.map((l, i) => (
                  <text key={i} x={12} y={44 + i * 18} className="conv-line">
                    gives {clip(name(l))}
                  </text>
                ))}
              </g>
            );
          const n = map.nodes.find((x) => x.id === id)!;
          const need = (opens.get(id) ?? []).map((c) => describeNeed(c, project)).join(' and ');
          return (
            <g
              key={id}
              className={`conv-node ${n.round === null ? 'never' : ''} ${n.ends ? 'ends' : ''}`}
              transform={`translate(${p.x},${p.y})`}
              role="button"
              tabIndex={0}
              aria-label={`${n.title}: ${need ? `opens with ${need}` : 'always open'}${n.round === null ? ', never opens' : ''}. Open it in Review.`}
              onClick={() => onOpen(id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpen(id)}
            >
              <rect width={W} height={p.h} rx={6} />
              <text x={12} y={22} className="conv-title">
                {`💬\u00a0${clip(n.title, 26)}`}
              </text>
              <text x={12} y={44} className="conv-line muted">
                {need ? `needs ${clip(need, 32)}` : 'always open'}
                {need && <title>needs {need}</title>}
              </text>
              {shown(n.gives).map((l, i) => (
                <text key={i} x={12} y={62 + i * 18} className="conv-line">
                  gives {clip(name(l))}
                </text>
              ))}
              {n.ends && (
                <text x={12} y={62 + shown(n.gives).length * 18} className="conv-line conv-ends">
                  ■ ends the story
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <p className="muted small conv-help">
        Each column opens once the ones before it have given what it needs. Arrows show what connects them. Click a conversation to open it in Review.
      </p>
    </div>
  );
}

function clip(s: string, n = 30): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}
