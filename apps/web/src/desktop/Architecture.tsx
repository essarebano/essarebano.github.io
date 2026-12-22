import { useLayoutEffect, useRef, useState } from 'react';
import overview from '../../../../docs/portfolio-os/ARCHITECTURE.md?raw';
import systemSource from '../../../../docs/portfolio-os/diagrams/system.mmd?raw';
import systemSourceUrl from '../../../../docs/portfolio-os/diagrams/system.mmd?url&no-inline';
import systemImage from '../../../../docs/portfolio-os/diagrams/system.svg?no-inline';
import buildSource from '../../../../docs/portfolio-os/diagrams/build-and-release.mmd?raw';
import buildSourceUrl from '../../../../docs/portfolio-os/diagrams/build-and-release.mmd?url&no-inline';
import buildImage from '../../../../docs/portfolio-os/diagrams/build-and-release.svg?no-inline';
import dependenciesSource from '../../../../docs/portfolio-os/diagrams/issue-dependencies.mmd?raw';
import dependenciesSourceUrl from '../../../../docs/portfolio-os/diagrams/issue-dependencies.mmd?url&no-inline';
import dependenciesImage from '../../../../docs/portfolio-os/diagrams/issue-dependencies.svg?no-inline';
import { readDiagram } from './diagram-source';
import { DiagramPreview } from './Diagram';
import './architecture.css';

const repository =
  'https://github.com/essarebano/essarebano.github.io/blob/main/';
const diagrams = [
  {
    id: 'system',
    title: 'System diagram',
    image: systemImage,
    width: 796,
    height: 656,
    alt: 'System diagram from the visitor through the office, desktop, pages and Terminal to browser storage',
    description:
      'A visitor can start in the office, on the desktop, on a static page or in Terminal. The desktop hosts the apps. The build puts the same Markdown in the pages, the apps and Terminal.',
    source: systemSource,
    sourceUrl: systemSourceUrl,
    relationship: 'connects to',
  },
  {
    id: 'build-and-release',
    title: 'Build and release workflow',
    image: buildImage,
    width: 370,
    height: 1152,
    alt: 'Build and release flow from a scoped branch to GitHub Pages verification',
    description:
      'A main push tests and archives the build, then waits for the owner’s approval. Approval publishes the same files. An approved rollback verifies and restores a retained build.',
    source: buildSource,
    sourceUrl: buildSourceUrl,
    relationship: 'leads to',
  },
  {
    id: 'issue-dependencies',
    title: 'Issue dependencies',
    image: dependenciesImage,
    width: 1420,
    height: 834,
    alt: 'Map of release and implementation prerequisites for nine-app qualification',
    description:
      'Planning snapshot from December 2026. Issue #9 closed on 5 December. The viewer shipped independently of the planned job monitor in #14.',
    source: dependenciesSource,
    sourceUrl: dependenciesSourceUrl,
    relationship: 'is a prerequisite for',
  },
];
const records = Object.entries(
  import.meta.glob<string>('../../../../docs/decisions/*.md', {
    eager: true,
    import: 'default',
    query: '?raw',
  }),
)
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([path, markdown]) => {
    const source = repository + path.slice(path.indexOf('docs/'));
    const [heading, ...body] = markdown.trim().split('\n');
    return { path, title: heading.replace(/^# /, ''), source, body };
  });

const diagram =
  overview
    .match(/## Target dependencies[\s\S]*?```mermaid\n([\s\S]*?)```/)?.[1]
    .trim() ?? '';
function diagramEdges(source: string) {
  const { labels, links } = readDiagram(source);
  return links.map(({ from, to, note }) => ({
    id: from + '-' + to,
    from: labels.get(from)!,
    to: labels.get(to)!,
    note,
  }));
}

const overviewEdges = diagramEdges(diagram);
const renderedDiagrams = diagrams.map((item) => ({
  ...item,
  edges: diagramEdges(item.source),
}));
type RenderedDiagram = (typeof renderedDiagrams)[number];

function renderInline(text: string, source: string) {
  return text.split(/(\[[^\]]+\]\([^)]+\)|`[^`]+`)/).map((part, index) => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      if (!URL.canParse(link[2], source)) return link[1];
      const url = new URL(link[2], source);
      return url.href.startsWith(repository + 'docs/') ? (
        <a
          key={index}
          href={url.href}
          target="_blank"
          rel="noopener"
          title="Opens in a new tab"
        >
          {link[1]} (new tab)
        </a>
      ) : (
        link[1]
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

const shortTitles: Record<string, string> = {
  '0001': 'Workspace',
  '0002': 'State',
  '0003': 'Persistence',
  '0004': 'Shell',
  '0005': 'Content',
  '0006': 'Deployment',
  '0007': 'Analytics',
  '0008': 'Storage',
  '0009': 'Components',
};
function shortTitle(title: string) {
  const number = title.match(/^ADR (\d+):/)?.[1];
  return number && shortTitles[number]
    ? number + ' · ' + shortTitles[number]
    : title;
}

const launchSteps = [
  [
    'Launcher',
    'A labeled shortcut passes the selected app ID to the desktop host.',
    'apps/web/src/desktop/main.tsx',
  ],
  [
    'Window runtime',
    'The host looks up saved bounds. The runtime focuses an existing instance or creates a window from the app registry.',
    'packages/runtime/src/windows.ts',
  ],
  [
    'Window state',
    'Zustand publishes the new back-to-front order. The last visible window is active.',
    'packages/runtime/src/windows.ts',
  ],
  [
    'Frame',
    'React renders the title, controls and content area. The layout determines the visible bounds.',
    'apps/web/src/desktop/WindowFrame.tsx',
  ],
  [
    'Terminal module',
    'The first launch requests Terminal on demand. While it loads, the frame shows progress.',
    'apps/web/src/desktop/main.tsx',
  ],
  [
    'Keyboard focus',
    'The host focuses the window. Once loaded, the prompt takes typing unless you moved on or use touch.',
    'apps/web/src/desktop/windowFocus.ts',
  ],
];
const fileSteps = [
  [
    'Command field',
    'Run submits the command. Terminal dispatches cat directly and queues reads in order.',
    'apps/web/src/terminal/Terminal.tsx',
  ],
  [
    'Path lookup',
    'The file handler resolves the absolute path from the virtual root. The current directory can change without breaking this example.',
    'apps/web/src/terminal/files.ts',
  ],
  [
    'Virtual filesystem',
    'The shared filesystem reads a trusted, read-only file. Its text comes from the same portfolio data as the static pages.',
    'packages/filesystem/src/index.ts',
  ],
  [
    'Browser storage',
    'The adapter supplies the bundled project text. Guest files use IndexedDB when available. Reading this example requires no saved guest file.',
    'apps/web/src/adapters/guest-files.ts',
  ],
  [
    'Transcript',
    'React displays the result as plain text. The transcript lives in this window until you clear or close it.',
    'apps/web/src/terminal/Terminal.tsx',
  ],
];
function Walkthrough({ file }: { file: boolean }) {
  const [current, setCurrent] = useState(0);
  const steps = file ? fileSteps : launchSteps;
  return (
    <>
      <h2 tabIndex={-1}>
        {file ? 'Reading the project file' : 'Opening Terminal'}
      </h2>
      <p>
        {file
          ? 'Follow the command from Run to the transcript.'
          : 'Follow the shortcut from the desktop to a focused window.'}
      </p>
      <ol className="trace">
        {steps.map(([name, description, path], index) => (
          <li key={name}>
            <button
              aria-current={index === current ? 'step' : undefined}
              aria-expanded={index === current}
              onClick={() => setCurrent(index === current ? -1 : index)}
            >
              {index + 1}. {name}
            </button>
            {index === current && (
              <div>
                <p>{description}</p>
                <a href={repository + path} target="_blank" rel="noopener">
                  {path.split('/').at(-1)} (new tab)
                </a>
              </div>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}

function TextVersion({ item }: { item: RenderedDiagram }) {
  return (
    <details>
      <summary>Text version</summary>
      <ul>
        {item.edges.map(({ id, from, to, note }) => (
          <li key={id}>
            {from} {item.relationship} {to}
            {note && ' (' + note + ')'}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Diagram({ item }: { item: RenderedDiagram }) {
  return (
    <>
      <h2>{item.title}</h2>
      {item.id === 'issue-dependencies' && (
        <p className="map-summary">
          <strong>Shell prerequisites</strong>
          <br />
          Filesystem → editor and parser → shell execution → jobs and monitor.
        </p>
      )}
      <DiagramPreview item={item} title={item.title} />
      <p>{item.description}</p>
      {item.id === 'issue-dependencies' && (
        <details className="issue-paths" open>
          <summary>Prerequisite paths</summary>
          <p>
            <strong>Public release</strong>
            <br />
            Desktop, content and session checks → public release checks.
          </p>
          <p>
            <strong>Shell</strong>
            <br />
            Filesystem → editor and parser → shell execution → jobs and monitor.
          </p>
          <p>
            <strong>Qualification</strong>
            <br />
            Release checks, editor, jobs, tiling, viewer and simulation →
            nine-app review.
          </p>
        </details>
      )}
      <TextVersion item={item} />
      <details>
        <summary>Mermaid source</summary>
        <p>
          <a href={item.sourceUrl} download={item.id + '.mmd'}>
            Download Mermaid source
          </a>
        </p>
        <pre>{item.source}</pre>
      </details>
      <p>
        <a href={item.image} target="_blank" rel="noopener">
          Open full-size diagram (new tab)
        </a>
      </p>
      <p>
        <a
          href={repository + 'docs/portfolio-os/diagrams/' + item.id + '.mmd'}
          target="_blank"
          rel="noopener"
        >
          View this diagram on GitHub (new tab)
        </a>
      </p>
    </>
  );
}

const [system] = renderedDiagrams;

function Overview({ select }: { select: (value: string) => void }) {
  return (
    <>
      <h2>How this desktop works</h2>
      <DiagramPreview item={system} title={system.title} />
      <TextVersion item={system} />
      <p>
        React draws the windows in your browser. A Zustand store tracks their
        size, position and stacking order. Minimize Terminal and its transcript
        stays in memory. Refresh and you get a clean desktop.
      </p>
      <div className="trace-actions">
        <button onClick={() => select('launch')}>Window launch</button>
        <button onClick={() => select('file')}>Read a file</button>
      </div>
      <h3>What gets saved?</h3>
      <p>
        The desktop can save preferences, window positions and up to 100
        recognized commands locally. Natural questions stay in memory. Discovery
        progress has a separate record. Guest files use IndexedDB with a session
        fallback.
      </p>
      <h3>One source for five pages</h3>
      <p>
        Vite validates public Markdown and builds five HTML pages that work
        without JavaScript. Terminal and the portfolio apps use the same data.
      </p>
      <h3>Components and performance</h3>
      <p>
        Shared controls live in <code>@portfolio/ui</code>. Terminal,
        Architecture and the portfolio articles load on demand. The browser test
        enforces a 200 KiB gzip limit for startup scripts.
      </p>
      <p className="document-link">
        <a href="/storybook/" target="_blank" rel="noopener">
          Explore Storybook (new tab)
        </a>
      </p>
      <p className="document-link">
        <a
          href={repository + 'tests/e2e/budget.spec.ts'}
          target="_blank"
          rel="noopener"
        >
          See the performance test (new tab)
        </a>
      </p>
    </>
  );
}
export default function Architecture({
  request,
}: {
  /** Another window asked for this document. A new id asks again. */
  request?: { id: number; view: 'overview' | 'decisions' | 'file' };
}) {
  const [selection, setSelection] = useState<string>(
    request?.view ?? 'overview',
  );
  const [seen, setSeen] = useState(request);
  if (request !== seen) {
    setSeen(request);
    if (request) setSelection(request.view);
  }
  const reader = useRef<HTMLDivElement>(null);
  const focusHeading = useRef(false);
  function follow(value: string) {
    focusHeading.current = true;
    setSelection(value);
  }
  useLayoutEffect(() => {
    reader.current?.scrollTo(0, 0);
    if (focusHeading.current) {
      reader.current?.querySelector('h2')?.focus({ preventScroll: true });
      focusHeading.current = false;
    }
  }, [selection, request]);
  const selectedDiagram = renderedDiagrams.find(({ id }) => id === selection);
  const record = records.find(({ path }) => path === selection);
  return (
    <section className="architecture">
      <div className="document-tools">
        <div className="document-sections" role="group" aria-label="Sections">
          <button
            onClick={() => setSelection('overview')}
            aria-pressed={
              !selectedDiagram && !record && selection !== 'decisions'
            }
          >
            Overview
          </button>
          <button
            onClick={() => setSelection(diagrams[0].id)}
            aria-pressed={!!selectedDiagram}
          >
            Diagrams
          </button>
          <button
            onClick={() => setSelection('decisions')}
            aria-pressed={!!record || selection === 'decisions'}
          >
            Decisions
          </button>
        </div>
        <select
          aria-label="Document"
          value={selection}
          onChange={(event) => setSelection(event.target.value)}
        >
          <option value="overview">Architecture overview</option>
          <optgroup label="Diagrams">
            {diagrams.map(({ id, title }) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </optgroup>
          <optgroup label="Walkthroughs">
            <option value="launch">Window launch</option>
            <option value="file">Read a file</option>
          </optgroup>
          <optgroup label="Decision records">
            <option value="decisions">All decisions</option>
            {records.map(({ path, title }) => (
              <option key={path} value={path}>
                {shortTitle(title)}
              </option>
            ))}
          </optgroup>
          <option value="roadmap">Roadmap</option>
        </select>
      </div>
      <div
        className="document-reader"
        ref={reader}
        tabIndex={0}
        role="region"
        aria-label="Document content"
      >
        <article
          key={selection + (request?.id ?? '')}
          data-diagram={selectedDiagram?.id}
        >
          {selectedDiagram ? (
            <Diagram item={selectedDiagram} />
          ) : record ? (
            <>
              <h2 tabIndex={-1}>{record.title}</h2>
              {record.body.map((line, index) => {
                if (!line.trim()) return null;
                if (line.startsWith('## '))
                  return <h3 key={index}>{line.slice(3)}</h3>;
                return <p key={index}>{renderInline(line, record.source)}</p>;
              })}
              <p>
                <a href={record.source} target="_blank" rel="noopener">
                  View this decision on GitHub (new tab)
                </a>
              </p>
            </>
          ) : selection === 'roadmap' ? (
            <>
              <h2>Planned application dependencies</h2>
              <p>
                The shell parser has its own tests. Terminal still dispatches
                commands directly. An interpreter and a separate content package
                are future work.
              </p>
              <ul>
                {overviewEdges.map(({ id, from, to }) => (
                  <li key={id}>
                    {from} → {to}
                  </li>
                ))}
              </ul>
              <details>
                <summary>Mermaid source</summary>
                <pre>{diagram}</pre>
              </details>
            </>
          ) : selection === 'decisions' ? (
            <>
              <h2>Decisions</h2>
              <p>
                Each record gives its status, the decision and the consequences.
              </p>
              <ul className="decision-list">
                {records.map(({ path, title }) => (
                  <li key={path}>
                    <button onClick={() => follow(path)}>{title}</button>
                  </li>
                ))}
              </ul>
            </>
          ) : selection === 'overview' ? (
            <Overview select={follow} />
          ) : (
            <Walkthrough file={selection === 'file'} />
          )}
          {!record && !selectedDiagram && (
            <p className="document-link">
              <a
                href={repository + 'docs/portfolio-os/ARCHITECTURE.md'}
                target="_blank"
                rel="noopener"
              >
                View the architecture source on GitHub (new tab)
              </a>
            </p>
          )}
        </article>
      </div>
    </section>
  );
}
