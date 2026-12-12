import { Button } from '@portfolio/ui';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { FileError, type FileInfo } from '@portfolio/filesystem';
import { guestFiles } from '../adapters/guest-files';
import './file-apps.css';

export interface FileRequest {
  path: string;
  existing: boolean;
}

function errorMessage(error: unknown) {
  return error instanceof FileError
    ? error.message
    : 'Guest file storage failed.';
}

export function FileExplorer({
  open,
  reset,
}: {
  open: (request: FileRequest) => void;
  reset: () => Promise<string>;
}) {
  const [directory, setDirectory] = useState('/home/guest');
  const [entries, setEntries] = useState<readonly FileInfo[]>([]);
  const [status, setStatus] = useState('');
  const [refresh, setRefresh] = useState(0);
  const directoryLabel = useRef<HTMLParagraphElement>(null);
  const focusDirectory = useRef(false);
  const memoryOnly = useSyncExternalStore(
    guestFiles.subscribeToStorage,
    guestFiles.isMemoryOnly,
  );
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
      (files) => {
        if (current) setEntries(files);
      },
      (error: unknown) => {
        if (!current) return;
        setEntries([]);
        setStatus(errorMessage(error));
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

  function visit(path: string) {
    setStatus('');
    if (path !== directory) {
      focusDirectory.current = true;
      setEntries([]);
    }
    setDirectory(path);
  }

  return (
    <section className="file-app">
      <h2>Browse virtual files</h2>
      <p ref={directoryLabel} tabIndex={-1}>
        <code>{directory}</code>
      </p>
      <div className="file-app-actions">
        <Button
          type="button"
          disabled={directory === '/'}
          onClick={() =>
            visit(directory.slice(0, directory.lastIndexOf('/')) || '/')
          }
        >
          Up
        </Button>
        <Button
          type="button"
          onClick={() =>
            open({
              path: directory.replace(/\/$/, '') + '/Untitled.txt',
              existing: false,
            })
          }
        >
          New file
        </Button>
        <Button
          tone="danger"
          type="button"
          onClick={() =>
            void reset().then((result) => {
              if (result) {
                visit('/home/guest');
                setStatus(result);
              }
            })
          }
        >
          Reset guest files
        </Button>
      </div>
      <ul className="file-app-list" aria-label="Files" role="list">
        {entries.map((entry) => (
          <li key={entry.path}>
            <Button
              type="button"
              onClick={() => {
                if (entry.kind === 'directory') visit(entry.path);
                else open({ path: entry.path, existing: true });
              }}
            >
              {entry.name}
              {entry.kind === 'directory' ? '/' : ''}
            </Button>
          </li>
        ))}
      </ul>
      <p role="status">
        {status || (memoryOnly ? 'Guest file storage is unavailable.' : '')}
      </p>
    </section>
  );
}

type SavedFile = { path: string; revision: string; text: string };

export function TextEditor({
  request,
  resetting,
  changed,
  busy,
}: {
  request?: FileRequest;
  resetting: boolean;
  changed: (dirty: boolean) => void;
  busy: (busy: boolean) => void;
}) {
  const [path, setPath] = useState(request?.path ?? '/home/guest/Untitled.txt');
  const [original, setOriginal] = useState<SavedFile>();
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [readOnly, setReadOnly] = useState(false);
  const [loading, setLoading] = useState(request?.existing ?? false);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [copyPath, setCopyPath] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const copyField = useRef<HTMLInputElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const focusSaveAction = useRef(false);

  useLayoutEffect(() => {
    if (!focusSaveAction.current) return;
    focusSaveAction.current = false;
    (conflict ? copyField : saveButton).current?.focus();
  }, [conflict]);

  useEffect(() => {
    if (!request?.existing) return;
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
        (error: unknown) => {
          if (!current) return;
          setStatus(errorMessage(error));
          setReadOnly(true);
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
    if (loading || saving || resetting || readOnly) return;
    const target = mode === 'copy' ? copyPath : path;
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
      setOriginal({ path: target, text, revision: saved.revision });
      setPath(target);
      setStatus(
        saved.persistence === 'durable'
          ? 'Saved.'
          : 'Saved for this session only.',
      );
      updateConflict(false);
      changed(false);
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
            ? 'Could not save at that path. Retry or choose another path.'
            : 'The file changed. Overwrite it or save a copy.',
        );
      } else {
        setStatus(errorMessage(error));
      }
    } finally {
      busy(false);
      setSaving(false);
    }
  }

  return (
    <form
      className="file-app"
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        if (!conflict) void save('edit');
      }}
    >
      <h2>Text document</h2>
      {original ? (
        <p>
          <code>{original.path}</code>
        </p>
      ) : (
        <label className="file-app-field">
          File path
          <input
            value={path}
            disabled={loading || saving || resetting || readOnly || conflict}
            onChange={(event) => setPath(event.target.value)}
          />
        </label>
      )}
      <label className="file-app-field">
        Content
        <textarea
          value={text}
          readOnly={readOnly || loading || saving || resetting}
          onChange={(event) => {
            const value = event.target.value;
            setText(value);
            if (!conflict) setStatus('');
            changed(value !== (original?.text ?? ''));
          }}
        />
      </label>
      {readOnly && <p>This file is read-only.</p>}
      {conflict ? (
        <div className="file-app-actions">
          <Button
            type="button"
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
          <Button
            type="button"
            disabled={saving || resetting}
            onClick={() => void save('copy')}
          >
            Save copy
          </Button>
        </div>
      ) : (
        <Button
          tone="primary"
          type="submit"
          ref={saveButton}
          disabled={loading || saving || resetting || readOnly}
        >
          Save
        </Button>
      )}
      <p role="status">
        {loading ? 'Opening file…' : saving ? 'Saving…' : status}
      </p>
    </form>
  );
}
