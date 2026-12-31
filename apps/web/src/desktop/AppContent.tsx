import { AppLoading } from '@portfolio/ui';
import {
  type ComponentType,
  lazy,
  type ReactElement,
  Suspense,
  useLayoutEffect,
  useState,
} from 'react';
import type { AppId } from './apps';
import type { DocumentId } from './documents';
import type { FileRequest } from './FileApps';
import { Settings } from './Settings';
import { desktopHistory } from './storage';
import type { useEditor } from './useEditor';
import { focusLoadedApp } from './windowFocus';

// A rejected React.lazy promise is cached. Remounting this wrapper on retry
// creates a fresh loader while the rest of the desktop stays mounted.
function lazyWindow<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
) {
  return function PendingWindow({ title, ...props }: P & { title: string }) {
    const [View] = useState(() => lazy(load));
    return (
      <Suspense fallback={<AppLoading title={title} />}>
        <View {...(props as P)} />
        <FocusOnLoad />
      </Suspense>
    );
  };
}
function FocusOnLoad() {
  useLayoutEffect(focusLoadedApp, []);
  return null;
}
const Portfolio = lazyWindow(() => import('../portfolio/Portfolio'));
const Terminal = lazyWindow(() => import('../terminal/Terminal'));
const Architecture = lazyWindow(() => import('./Architecture'));
const FileExplorer = lazyWindow(async () => ({
  default: (await import('./FileApps')).FileExplorer,
}));
const TextEditor = lazyWindow(async () => ({
  default: (await import('./FileApps')).TextEditor,
}));

/** What the apps ask of the desktop around them */
export interface Host {
  launch: (id: string) => void;
  /** Opens Terminal with the project example ready to run. */
  tryDemo: () => void;
  demoRequest: number;
  architecture: { request: number; doc: DocumentId };
  selectDocument: (doc: DocumentId) => void;
  openArchitecture: (doc: DocumentId) => void;
  openFile: (request: FileRequest) => void;
  editor: ReturnType<typeof useEditor>;
  settings: Parameters<typeof Settings>[0];
  reduceMotion: boolean;
}

/** The view of each app. Type checking fails when one is missing. */
export function AppContent({
  id,
  title,
  active,
  host,
}: {
  id: AppId;
  title: string;
  /** Whether this app is the one in front */
  active: boolean;
  host: Host;
}): ReactElement {
  const { launch, architecture, editor } = host;
  switch (id) {
    case 'profile':
    case 'projects':
      return (
        <Portfolio
          title={title}
          view={id}
          onDemo={host.tryDemo}
          onArchitecture={host.openArchitecture}
          onProjects={() => launch('projects')}
          onTerminal={() => launch('terminal')}
        />
      );
    case 'terminal':
      return (
        <Terminal
          title={title}
          embedded
          demoRequest={host.demoRequest}
          onProject={() => launch('projects')}
          onTrace={() => host.openArchitecture('file')}
          historyStore={desktopHistory}
          active={active}
          reduced={host.reduceMotion}
        />
      );
    case 'architecture':
      return (
        <Architecture
          title={title}
          selection={architecture.doc}
          request={architecture.request}
          select={host.selectDocument}
        />
      );
    case 'files':
      return <FileExplorer title={title} open={host.openFile} />;
    case 'editor':
      return (
        <TextEditor
          key={editor.editor?.id ?? 0}
          title={title}
          request={editor.editor?.request}
          resetting={editor.resetting}
          active={active}
          {...editor.reports}
        />
      );
    case 'settings':
      return <Settings {...host.settings} />;
  }
}
