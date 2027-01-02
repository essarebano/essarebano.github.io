/**
 * Every document in Architecture, by the name its link uses. The desktop reads
 * this list to check a link before it loads the documents themselves.
 */
export const documents = {
  overview: 'Architecture overview',
  system: 'System diagram',
  'build-and-release': 'Build and release workflow',
  'issue-dependencies': 'Issue dependencies',
  launch: 'Window launch',
  file: 'Read a file',
  decisions: 'All decisions',
  '0001': '0001 · Workspace',
  '0002': '0002 · State',
  '0003': '0003 · Persistence',
  '0004': '0004 · Shell',
  '0005': '0005 · Content',
  '0006': '0006 · Deployment',
  '0007': '0007 · Analytics',
  '0008': '0008 · Storage',
  '0009': '0009 · Components',
  '0010': '0010 · Licensing',
  '0011': '0011 · Art catalog',
  '0012': '0012 · Simple profile',
  '0013': '0013 · Race in ticks',
  '0014': '0014 · Race page',
  '0015': '0015 · Race models and handling',
  '0016': '0016 · Race nitro and lanes',
  '0017': '0017 · Race drift and whole cars',
  roadmap: 'Roadmap',
};
export type DocumentId = keyof typeof documents;
export const documentIds = Object.keys(documents) as DocumentId[];
