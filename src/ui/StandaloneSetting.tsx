import { conversationsOf } from '../core/conversations';
import type { StoryProject } from '../core/isr';
import type { Update } from './projectOps';

/**
 * "Each conversation stands on its own" (StoryProject.standaloneConversations, or @standalone in a script): for a game
 * where the player walks up to whoever they like, so the game starts each conversation itself. Nothing has to lead to
 * a conversation or open it, so Things to check stops asking for that; Playtest can play any one by itself. Shown
 * only for a story with conversations.
 */
export function StandaloneSetting({ project, update }: { project: StoryProject; update: Update }) {
  if (!conversationsOf(project).length) return null;
  const on = !!project.standaloneConversations;
  return (
    <div className="field dialogue-only-setting">
      <label>
        <input
          type="checkbox"
          checked={on}
          onChange={(e) =>
            update((d) => {
              if (e.target.checked) d.standaloneConversations = true;
              else delete d.standaloneConversations;
            })
          }
        />{' '}
        <strong>Each conversation stands on its own</strong>
      </label>
      <span className="muted small">
        {on
          ? 'The game starts each conversation whenever it likes, so none has to be reached from another, opened by one, or lead to an ending. Every conversation is still in the one file the game gets. To try one by itself, pick it in Playtest’s list next to Voices (or on the playable page’s title page).'
          : 'For a game where the player can talk to anyone in any order: the game starts each conversation itself. Nothing has to lead to a conversation or open it, and you can test each one alone.'}
      </span>
    </div>
  );
}
