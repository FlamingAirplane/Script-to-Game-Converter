import { useEffect, useState } from 'react';
import { conversationsOf, removeConversation, renameConversation, setOpens, setPassageConversation, startConversation } from '../../core/conversations';
import { conditionToInk } from '../../core/inkgen';
import { conditionInWords } from '../../core/gating';
import type { Passage, StoryProject } from '../../core/isr';
import type { Update } from '../projectOps';
import { askConfirm, askText } from '../ask';
import { AddCondition } from './ChoiceEditor';

const START_HERE = '__start_here__';

/**
 * Review → Passage settings: which conversation the passage is in, and for the passage a conversation starts with, its
 * title and when it's open (see core/conversations.ts).
 */
export function ConversationSetting({ project, passage, update }: { project: StoryProject; passage: Passage; update: Update }) {
  const all = conversationsOf(project);
  const conv = all.find((c) => c.id === passage.conversation);
  const starts = !!conv && conv.id === passage.id;
  const [titleDraft, setTitleDraft] = useState(conv?.title ?? '');
  useEffect(() => setTitleDraft(conv?.title ?? ''), [conv?.id, conv?.title]);
  const pid = passage.id;

  return (
    <div className="act-setting conversation-setting">
      <label>
        <strong>💬 Conversation</strong>{' '}
        <select
          className="input small"
          aria-label="The scene's conversation"
          value={conv?.id ?? ''}
          onChange={async (e) => {
            const v = e.target.value;
            if (v === START_HERE) {
              const title = await askText('What does the player pick to start it? (someone, or a place)', passage.title, { ok: 'Start the conversation' });
              if (title?.trim()) update((d) => startConversation(d, pid, title.trim()));
            } else update((d) => setPassageConversation(d, pid, v || undefined));
          }}
        >
          <option value="">In no conversation</option>
          {all.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
          {!all.some((c) => c.id === pid) && <option value={START_HERE}>A new conversation, starting here…</option>}
        </select>
      </label>
      {conv && starts ? (
        <>
          <input
            className="input small"
            aria-label="The conversation's title"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={() => titleDraft.trim() && titleDraft !== conv.title && update((d) => renameConversation(d, conv.id, titleDraft.trim()))}
          />
          <span className="muted small">open</span>
          {conv.opens.length === 0 && <span className="small">always</span>}
          {conv.opens.map((cond, i) => (
            <span key={i} className="chip cond" title={`The conversation is offered only while this is true. In Ink: ${conditionToInk(cond)}`}>
              when {conditionInWords(cond, project)}
              <button
                className="chip-x"
                aria-label="Remove this condition"
                title="Remove this condition"
                onClick={() =>
                  update((d) =>
                    setOpens(
                      d,
                      conv.id,
                      conv.opens.filter((_, j) => j !== i),
                    ),
                  )
                }
              >
                ×
              </button>
            </span>
          ))}
          <AddCondition
            project={project}
            label="Add a condition: the conversation opens only when…"
            onAdd={(cond) => update((d) => setOpens(d, conv.id, [...conv.opens, cond]))}
          />
          <button
            className="btn tiny"
            onClick={async () =>
              (await askConfirm(`Remove the conversation “${conv.title}”? Its scenes stay, in no conversation.`, { ok: 'Remove the conversation' })) && update((d) => removeConversation(d, conv.id))
            }
          >
            Remove conversation
          </button>
        </>
      ) : conv ? (
        <span className="muted small">Part of “{conv.title}”, which starts at its own first scene.</span>
      ) : (
        <span className="muted small">
          Split the story into conversations the player picks from the world, opened by what they find. End one with “Back to the world”.
        </span>
      )}
    </div>
  );
}
