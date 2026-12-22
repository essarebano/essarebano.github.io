import { apps } from './apps.ts';
import { documentIds, type DocumentId } from './documents.ts';

export interface AppLink {
  app: (typeof apps)[number]['id'];
  doc?: DocumentId;
}

/** The address of an app. Architecture adds the document it shows. */
export function linkTo(app: string, doc?: DocumentId) {
  const named = app === 'architecture' && doc && doc !== 'overview';
  return '#app=' + app + (named ? '&doc=' + doc : '');
}

// Only these exact addresses open anything, so nothing else in a link is used.
const links = new Map<string, AppLink>([
  ...apps.map(({ id }) => [linkTo(id), { app: id }] as const),
  ...documentIds.map(
    (doc) =>
      ['#app=architecture&doc=' + doc, { app: 'architecture', doc }] as const,
  ),
  [linkTo('architecture'), { app: 'architecture', doc: 'overview' }],
]);

export function readLink(hash: string) {
  return links.get(hash);
}
