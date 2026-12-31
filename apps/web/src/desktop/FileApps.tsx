import { Button, Icon } from '@portfolio/ui';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { FileError, normalizePath, type FileInfo } from '@portfolio/filesystem';
import { guestFiles } from '../adapters/guest-files';
import './file-apps.css';

export interface FileRequest {
  path: string;
  existing: boolean;
}

const home = '/home/guest';
const projects = '/portfolio/Projects';
const fileLimit = 1024 * 1024;

const within = (path: string, root: string) =>
  path === root || path.startsWith(root + '/');
const visitorFolder = (path: string) =>
  within(path, home) || within(path, '/tmp');

function useMemoryOnly() {
  return useSyncExternalStore(
    guestFiles.subscribeToStorage,
    guestFiles.isMemoryOnly,
  );
}

function StorageWarning() {
  return (
    <p className="file-app-warning">
      Browser storage is unavailable or full. Changes last only until you reload
      or close this page.
    </p>
  );
}

function sizeLabel(bytes: number) {
  if (bytes === 1) return '1 byte';
  return bytes < 1024 ? bytes + ' bytes' : (bytes / 1024).toFixed(1) + ' KB';
}

function FileRow({ entry, choose }: { entry: FileInfo; choose: () => void }) {
  const folder = entry.kind === 'directory';
  return (
    <li>
      <Button onClick={choose}>
        <span aria-hidden="true">
          <Icon name={folder ? 'files' : 'file'} />
        </span>
        <span>{entry.name}</span>
        <span>
          {folder
            ? 'Folder'
            : sizeLabel(entry.size) + (entry.writable ? '' : ', read-only')}
        </span>
      </Button>
    </li>
  );
}

export function FileExplorer({
  open,
}: {
  /** Asks for a file in Text editor, or for a new one. */
  open: (request: FileRequest) => void;
}) {
  const [directory, setDirectory] = useState(projects);
  const [listing, setListing] = useState<{
    path: string;
    entries: readonly FileInfo[];
    error?: string;
  }>();
  const [refresh, setRefresh] = useState(0);
  const directoryLabel = useRef<HTMLParagraphElement>(null);
  const focusDirectory = useRef(false);
  const memoryOnly = useMemoryOnly();

  useEffect(() => {
    const refreshFiles = () => setRefresh((value) => value + 1);
    const unsubscribe = guestFiles.subscribe(refreshFiles);
    window.addEventListener('focus', refreshFiles);
    return () => {
      unsubscribe();
      window.removeEventListener('focus', refreshFiles);
    };
  }, []);

  useEffect(() => {
    let current = true;
    void guestFiles.list(directory).then(
      (entries) => {
        if (current) setListing({ path: directory, entries });
      },
      (error: unknown) => {
        if (!current) return;
        setListing({
          path: directory,
          entries: [],
          error:
            error instanceof FileError
              ? 'This folder no longer exists. Choose My files or Up.'
              : 'Couldn’t read this folder. Choose another folder.',
        });
      },
    );
    return () => {
      current = false;
    };
  }, [directory, refresh]);

  useLayoutEffect(() => {
    if (!focusDirectory.current) return;
    focusDirectory.current = false;
    directoryLabel.current?.focus();
  }, [directory]);

  // A row or a disabled Up cannot keep focus, so the new folder takes it.
  function enter(path: string) {
    focusDirectory.current = path !== directory;
    setDirectory(path);
  }

  const shown = listing?.path === directory ? listing : undefined;
  // Bundled dotfiles stay hidden, as they do in Terminal's ls.
  const entries =
    shown?.entries.filter(
      (entry) => visitorFolder(entry.path) || !entry.name.startsWith('.'),
    ) ?? [];

  return (
    <section className="file-app">
      <div className="file-app-actions">
        <Button
          aria-pressed={within(directory, projects)}
          onClick={() => setDirectory(projects)}
        >
          Project files
        </Button>
        <Button
          aria-pressed={within(directory, home)}
          onClick={() => setDirectory(home)}
        >
          My files
        </Button>
        <Button
          disabled={directory === '/'}
          onClick={() =>
            enter(directory.slice(0, directory.lastIndexOf('/')) || '/')
          }
        >
          Up
        </Button>
        <Button
          tone="primary"
          onClick={() =>
            open({
              path:
                (visitorFolder(directory) ? directory : home) + '/Untitled.txt',
              existing: false,
            })
          }
        >
          New file
        </Button>
      </div>
      <p ref={directoryLabel} tabIndex={-1}>
        <code>{directory}</code>
      </p>
      <ul
        className="file-app-list"
        aria-label={'Files in ' + directory}
        role="list"
      >
        {entries.map((entry) => (
          <FileRow
            key={entry.path}
            entry={entry}
            choose={() => {
              if (entry.kind === 'directory') enter(entry.path);
              else open({ path: entry.path, existing: true });
            }}
          />
        ))}
      </ul>
      <p role="status">
        {!shown
          ? 'Loading files…'
          : (shown.error ??
            (entries.length
              ? ''
              : directory === home
                ? 'No files here yet. Choose New file, then save it.'
                : 'This folder is empty.'))}
      </p>
      {memoryOnly && <StorageWarning />}
    </section>
  );
}

type SavedFile = { path: string; revision: string; text: string };

function saveError(error: unknown, text: string) {
  if (!(error instanceof FileError)) return 'Not saved. Try again.';
  switch (error.code) {
    case 'QUOTA':
      return new TextEncoder().encode(text).length > fileLimit
        ? 'Not saved. A file can hold up to 1 MiB. Shorten the text and save again.'
        : 'Not saved. Your saved files are full. Shorten the text, or copy it elsewhere and use Reset this desktop… in Settings.';
    case 'NOT_FOUND':
    case 'NOT_DIRECTORY':
      return 'Not saved. That folder doesn’t exist. Check the path.';
    case 'IS_DIRECTORY':
      return 'Not saved. A folder has that name.';
    case 'READ_ONLY':
      return 'Not saved. Choose a path inside /home/guest.';
    default:
      return 'Not saved. Check the file path.';
  }
}

export function TextEditor({
  request,
  resetting,
  active,
  changed,
  savedForSession,
  busy,
}: {
  /** The file to open. Without one, the editor starts a new file. */
  request?: FileRequest;
  /** Holds the text and every save while the desktop is being reset. */
  resetting: boolean;
  /** Whether Ctrl or Cmd+S belongs here when nothing has focus. */
  active: boolean;
  /** Says whether there is text to lose. */
  changed: (dirty: boolean) => void;
  /** A save that lasts only until the page is left. */
  savedForSession: () => void;
  /** Says when a save starts and ends. */
  busy: (busy: boolean) => void;
}) {
  const [path, setPath] = useState(request?.path ?? home + '/Untitled.txt');
  const [original, setOriginal] = useState<SavedFile>();
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [readOnly, setReadOnly] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(request?.existing ?? false);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [copyPath, setCopyPath] = useState('');
  const memoryOnly = useMemoryOnly();
  const form = useRef<HTMLFormElement>(null);
  const pathField = useRef<HTMLInputElement>(null);
  const content = useRef<HTMLTextAreaElement>(null);
  const copyField = useRef<HTMLInputElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const focusSaveAction = useRef(false);
  const focusContent = useRef(false);
  const shortcut = useRef(() => {});
  const activeWindow = useRef(active);

  // A crash takes the text with it, so nothing is left to warn about.
  useLayoutEffect(() => () => changed(false), []);

  useLayoutEffect(() => {
    if (!focusSaveAction.current) return;
    focusSaveAction.current = false;
    (conflict ? copyField : saveButton).current?.focus();
  }, [conflict]);

  // Saving a new file replaces its path field with the saved path.
  useLayoutEffect(() => {
    if (!focusContent.current) return;
    focusContent.current = false;
    content.current?.focus();
  }, [original]);

  useEffect(() => {
    if (!request?.existing) {
      // Reading now tells the visitor before they type if storage is blocked.
      void guestFiles.stat(home);
      return;
    }
    let current = true;
    void Promise.all([
      guestFiles.readText(request.path),
      guestFiles.stat(request.path),
    ])
      .then(
        ([file, info]) => {
          if (!current) return;
          setOriginal({ path: request.path, ...file });
          setText(file.text);
          setReadOnly(!info.writable);
        },
        () => {
          if (!current) return;
          setFailed(true);
          setStatus(
            'Couldn’t open this file. It may have been removed. Choose another in File explorer.',
          );
        },
      )
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [request]);

  async function save(mode: 'edit' | 'overwrite' | 'copy') {
    if (loading || saving || resetting || readOnly || failed) return;
    let target: string;
    try {
      target = normalizePath(mode === 'copy' ? copyPath : path);
    } catch (error) {
      setStatus(saveError(error, text));
      return;
    }
    const startedInEditor = form.current?.contains(document.activeElement);
    function updateConflict(next: boolean) {
      focusSaveAction.current =
        next !== conflict &&
        !!startedInEditor &&
        (document.activeElement === document.body ||
          !!form.current?.contains(document.activeElement));
      setConflict(next);
    }
    const expectedRevision =
      mode === 'copy'
        ? null
        : mode === 'overwrite'
          ? undefined
          : (original?.revision ?? null);
    busy(true);
    setSaving(true);
    setStatus('');
    try {
      const saved = await guestFiles.writeText(target, text, {
        expectedRevision,
      });
      focusContent.current = document.activeElement === pathField.current;
      setOriginal({ path: target, text, revision: saved.revision });
      setPath(target);
      setStatus(
        saved.persistence === 'durable'
          ? 'Saved.'
          : 'Saved for this session only.',
      );
      updateConflict(false);
      changed(false);
      if (saved.persistence !== 'durable') savedForSession();
    } catch (error) {
      if (error instanceof FileError && error.code === 'CONFLICT') {
        if (mode !== 'copy') {
          updateConflict(true);
          const separator = target.lastIndexOf('/');
          setCopyPath(
            target.slice(0, separator + 1) +
              'Copy of ' +
              target.slice(separator + 1),
          );
        }
        setStatus(
          mode === 'copy'
            ? 'Not saved. That name is taken. Choose another copy path.'
            : original
              ? 'Not saved. This file changed somewhere else. Overwrite it or save a copy.'
              : 'Not saved. A file with that name already exists. Overwrite it or save a copy.',
        );
      } else {
        setStatus(saveError(error, text));
      }
    } finally {
      busy(false);
      setSaving(false);
    }
  }

  useLayoutEffect(() => {
    activeWindow.current = active;
    shortcut.current = () => {
      if (readOnly) setStatus('Not saved. This file is read-only.');
      else if (conflict) copyField.current?.focus();
      else void save('edit');
    };
  });

  // Ctrl or Cmd+S belongs to the editor only while its window has the keyboard.
  useEffect(() => {
    function saveOnShortcut(event: KeyboardEvent) {
      if (
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== 's'
      )
        return;
      const target = event.target as Node;
      if (
        !form.current?.closest('.desk-frame')?.contains(target) &&
        !(target === document.body && activeWindow.current)
      )
        return;
      event.preventDefault();
      if (!event.repeat) shortcut.current();
    }
    document.addEventListener('keydown', saveOnShortcut);
    return () => document.removeEventListener('keydown', saveOnShortcut);
  }, []);

  const unavailable = loading || saving || resetting;

  return (
    <form
      className="file-app file-editor"
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        void save(conflict ? 'copy' : 'edit');
      }}
    >
      <div className="file-app-bar">
        {original || request?.existing ? (
          <p>
            <code>{original?.path ?? path}</code>
          </p>
        ) : (
          <label className="file-app-field">
            File path
            <input
              ref={pathField}
              value={path}
              readOnly={unavailable || conflict}
              onChange={(event) => setPath(event.target.value)}
            />
          </label>
        )}
        {!conflict && !readOnly && !failed && (
          <Button
            tone="primary"
            type="submit"
            ref={saveButton}
            aria-disabled={unavailable}
          >
            Save
          </Button>
        )}
      </div>
      {conflict && (
        <div className="file-app-bar">
          <Button
            disabled={saving || resetting}
            onClick={() => void save('overwrite')}
          >
            Overwrite file
          </Button>
          <label className="file-app-field">
            Copy path
            <input
              ref={copyField}
              value={copyPath}
              disabled={saving || resetting}
              onChange={(event) => setCopyPath(event.target.value)}
            />
          </label>
          <Button type="submit" disabled={saving || resetting}>
            Save copy
          </Button>
        </div>
      )}
      {readOnly && <p>This file comes with the site. It is read-only.</p>}
      <textarea
        ref={content}
        aria-label="Content"
        data-initial-focus
        value={text}
        readOnly={readOnly || failed || unavailable}
        onChange={(event) => {
          const value = event.target.value;
          setText(value);
          if (!conflict) setStatus('');
          changed(value !== (original?.text ?? ''));
        }}
      />
      <p role="status">
        {loading ? 'Opening file…' : saving ? 'Saving…' : status}
      </p>
      {memoryOnly && <StorageWarning />}
    </form>
  );
}
