import type { Passage, StoryProject } from '../core/isr';
import { foldGroups } from '../core/scenes';

// The scenes of a story as <option>s for a dropdown (where a choice leads, what comes after a scene, where the story
// starts…). In a long story a flat list of fifty titles is hard to use, so they come under their group's heading (its
// conversation, act, or screenplay scene) and each is listed by its own title only, never behind a shared prefix like
// "Continue to", so typing a title's first letters in an open list jumps to it.

/** Above this many scenes, the list is grouped (when the story has groups worth showing). */
const GROUP_FROM = 12;

export interface SceneGroupOptions {
  label: string;
  scenes: Passage[];
}

/** The scenes to offer, in story order, grouped when the story is long enough for that to help. */
export function sceneChoices(project: Pick<StoryProject, 'passages' | 'conversations' | 'acts'>, exclude?: string): SceneGroupOptions[] {
  const scenes = project.passages.filter((p) => p.id !== exclude);
  if (scenes.length <= GROUP_FROM) return [{ label: '', scenes }];
  const { kind, groups } = foldGroups(project);
  // Screenplay scenes of one passage each would only repeat the titles.
  if (kind === 'scene' && !groups.some((g) => g.members.length > 1)) return [{ label: '', scenes }];
  const byId = new Map(scenes.map((p) => [p.id, p]));
  const placed = new Set<string>();
  const out: SceneGroupOptions[] = [];
  for (const g of groups) {
    const members = g.members.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
    members.forEach((p) => placed.add(p.id));
    if (members.length) out.push({ label: kind === 'conversation' ? `💬 ${g.title}` : kind === 'act' ? `🎭 ${g.title}` : g.title, scenes: members });
  }
  const rest = scenes.filter((p) => !placed.has(p.id));
  if (rest.length) out.push({ label: kind === 'conversation' ? 'In no conversation' : kind === 'act' ? 'In no act' : 'Other scenes', scenes: rest });
  return out;
}

/** A scene's name in a list: its title, and its id too when another scene has the same title (or for developers). */
export function sceneLabel(project: Pick<StoryProject, 'passages'>, p: Passage, withId = false): string {
  const twin = project.passages.some((x) => x !== p && x.title === p.title);
  return withId || twin ? `${p.title} (${p.id})` : p.title;
}

/**
 * The scenes as <option>s, under <optgroup>s when grouped (by group name). `heading` labels a flat list (e.g. "Go on
 * to…"), so a list mixing scenes with other entries ("End the story here") still says what picking a scene means.
 */
export function SceneOptions({ project, exclude, heading, withIds = false }: { project: Pick<StoryProject, 'passages' | 'conversations' | 'acts'>; exclude?: string; heading?: string; withIds?: boolean }) {
  const groups = sceneChoices(project, exclude);
  const options = (scenes: Passage[]) =>
    scenes.map((p) => (
      <option key={p.id} value={p.id}>
        {sceneLabel(project, p, withIds)}
      </option>
    ));
  if (groups.length === 1 && !groups[0].label) return heading ? <optgroup label={heading}>{options(groups[0].scenes)}</optgroup> : <>{options(groups[0].scenes)}</>;
  return (
    <>
      {groups.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {options(g.scenes)}
        </optgroup>
      ))}
    </>
  );
}
