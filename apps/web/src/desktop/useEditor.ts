import { useEffect, useRef, useState } from 'react';
import { guestFiles } from '../adapters/guest-files';
import type { FileRequest } from './FileApps';

/** What Text editor shows, and the care that unsaved text needs. */
export function useEditor() {
  const [editor, setEditor] = useState<{ id: number; request: FileRequest }>();
  const editorSequence = useRef(0);
  const editorDirty = useRef(false);
  const editorBusy = useRef(false);
  // Closing the editor keeps these files, but leaving the page loses them.
  const sessionFiles = useRef(false);
  const resetInProgress = useRef(false);
  const [resetting, setResetting] = useState(false);
  const [discarding, setDiscarding] = useState<{ proceed: () => void }>();

  useEffect(() => {
    function protectDraft(event: BeforeUnloadEvent) {
      if (
        editorDirty.current ||
        editorBusy.current ||
        sessionFiles.current ||
        resetInProgress.current
      )
        event.preventDefault();
    }
    window.addEventListener('beforeunload', protectDraft);
    return () => window.removeEventListener('beforeunload', protectDraft);
  }, []);

  // Runs the action now, or after the visitor agrees to lose unsaved text.
  function unlessUnsaved(action: () => void) {
    if (!editorDirty.current) {
      action();
      return;
    }
    setDiscarding({
      proceed() {
        editorDirty.current = false;
        action();
      },
    });
  }

  async function clearFiles() {
    resetInProgress.current = true;
    setResetting(true);
    try {
      const update = await guestFiles.resetGuest();
      editorDirty.current = false;
      sessionFiles.current = false;
      return update.persistence;
    } catch {
      return;
    } finally {
      resetInProgress.current = false;
      setResetting(false);
    }
  }

  return {
    /** The file to show. A new id starts the editor again. */
    editor,
    show(request: FileRequest) {
      setEditor({ id: ++editorSequence.current, request });
    },
    empty: () => setEditor(undefined),
    isDirty: () => editorDirty.current,
    /** Whether a file operation is running, so nothing may close or change */
    isBusy: () => editorBusy.current || resetInProgress.current,
    /** What the editor reports while it is open */
    reports: {
      changed(dirty: boolean) {
        editorDirty.current = dirty;
      },
      savedForSession() {
        sessionFiles.current = true;
      },
      busy(running: boolean) {
        editorBusy.current = running;
      },
    },
    unlessUnsaved,
    /** Set while the visitor decides about unsaved text */
    discarding,
    decided: () => setDiscarding(undefined),
    clearFiles,
    resetting,
  };
}
