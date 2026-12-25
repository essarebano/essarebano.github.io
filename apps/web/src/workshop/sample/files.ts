import { createFilesystem } from '@portfolio/filesystem';
import { projectFile } from '../../portfolio/demo';

/** Files that last until the story is left. They stand in for guest-files.ts. */
let saved: unknown;
export const guestFiles = createFilesystem({
  storage: {
    read: () => Promise.resolve(saved),
    replace(_, next) {
      saved = next;
      return Promise.resolve(true);
    },
  },
  trusted: {
    [projectFile]: 'A sample file.\nIt came with the story.\n',
    '/portfolio/README.txt': 'Sample files for the workshop.\n',
  },
});
