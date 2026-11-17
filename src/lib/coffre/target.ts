import { STEP_TARGET } from '../studio-retired.ts';

export type StudioTargetKind = 'personnage' | 'lieu' | 'prise' | 'sequence' | 'plan' | 'asset';

/** Where a creation opens: a shot or a plan opens Shots, a sequence or an asset the Montage tool,
 * a character or a place its card on /mon-studio. Never the retired pipeline, never StoryWeave. */
export function studioTarget(kind: StudioTargetKind, id: string, project: string | null, demo = false): string {
  const query = new URLSearchParams();
  if (demo) query.set('demo', '1');
  if (project) query.set('project', project);
  if (kind === 'personnage' || kind === 'lieu') {
    query.set('type', kind === 'personnage' ? 'personnages' : 'lieux');
    query.set('item', id);
    return `/mon-studio?${query}`;
  }
  if (kind === 'sequence' || kind === 'asset') {
    query.set(kind, id);
    return `/studio?${query}#${STEP_TARGET.edit}`;
  }
  return `/studio${query.size ? `?${query}` : ''}#${STEP_TARGET.shoot}`;
}
