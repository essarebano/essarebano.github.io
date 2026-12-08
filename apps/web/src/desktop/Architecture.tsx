import { useState } from 'react';
import overview from '../../../../docs/portfolio-os/ARCHITECTURE.md?raw';
import buildSource from '../../../../docs/portfolio-os/diagrams/build-and-release.mmd?raw';
import buildSourceUrl from '../../../../docs/portfolio-os/diagrams/build-and-release.mmd?url&no-inline';
import buildImage from '../../../../docs/portfolio-os/diagrams/build-and-release.png';
import dependenciesSource from '../../../../docs/portfolio-os/diagrams/issue-dependencies.mmd?raw';
import dependenciesSourceUrl from '../../../../docs/portfolio-os/diagrams/issue-dependencies.mmd?url&no-inline';
import dependenciesImage from '../../../../docs/portfolio-os/diagrams/issue-dependencies.png';
import './architecture.css';

const repository =
  'https://github.com/essarebano/essarebano.github.io/blob/main/';
const diagrams = [
  {
    id: 'build-and-release',
    title: 'Build and release workflow',
    image: buildImage,
    alt: 'Build and release flow from a scoped branch to GitHub Pages verification',
    description:
      'Development and review lead to a SHA-tagged archive. Production deployment requires approval of the full commit SHA.',
    source: buildSource,
    sourceUrl: buildSourceUrl,
    relationship: 'leads to',
  },
  {
    id: 'issue-dependencies',
    title: 'Issue dependencies',
    image: dependenciesImage,
    alt: 'Map of release and implementation prerequisites for nine-app qualification',
    description:
      'Arrows run from prerequisites to dependent issues, ending at nine-app release qualification.',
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

const diagram = overview.match(/```mermaid\n([\s\S]*?)```/)?.[1].trim() ?? '';
function diagramEdges(source: string) {
  const labels = new Map<string, string>();
  const links: { from: string; to: string; note?: string }[] = [];

  function readNode(expression: string) {
    const match = /^\s*(\w+)(?:\[(.*)\])?\s*$/.exec(expression);
    if (!match) return;
    const [, id, label] = match;
    if (label) labels.set(id, label.replace(/^"(.*)"$/, '$1'));
    return id;
  }

  // The checked-in diagrams use solid arrows and quoted labels on dotted arrows.
  for (const line of source.split('\n')) {
    const [start, note, end] = line.split(
      /\s+-->\s+|\s+-\.\s+"([^"]+)"\s+\.->\s+/,
    );
    const from = readNode(start);
    const to = end && readNode(end);
    if (from && to) links.push({ from, to, note });
  }

  return links.map(({ from, to, note }) => ({
    id: from + '-' + to,
    from: labels.get(from) ?? from,
    to: labels.get(to) ?? to,
    note,
  }));
}

const overviewEdges = diagramEdges(diagram);
const renderedDiagrams = diagrams.map((item) => ({
  ...item,
  edges: diagramEdges(item.source),
}));

function renderInline(text: string, source: string) {
  return text.split(/(\[[^\]]+\]\([^)]+\)|`[^`]+`)/).map((part, index) => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      if (!URL.canParse(link[2], source)) return link[1];
      const url = new URL(link[2], source);
      return url.href.startsWith(repository + 'docs/') ? (
        <a key={index} href={url.href}>
          {link[1]}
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

export default function Architecture() {
  const [selection, setSelection] = useState('overview');
  const selectedDiagram = renderedDiagrams.find(({ id }) => id === selection);
  const record = records.find(({ path }) => path === selection);

  return (
    <section className="architecture" data-diagram={selectedDiagram?.id}>
      <label className="architecture-picker">
        Document
        <select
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
          <optgroup label="Decision records">
            {records.map(({ path, title }) => (
              <option key={path} value={path}>
                {title}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      {selectedDiagram ? (
        <article>
          <h2>{selectedDiagram.title}</h2>
          <p>{selectedDiagram.description}</p>
          <p>
            <a href={selectedDiagram.image} target="_blank" rel="noopener">
              Open full-size diagram (new tab)
            </a>
          </p>
          <p>
            <a
              href={`${repository}docs/portfolio-os/diagrams/${selectedDiagram.id}.mmd`}
              target="_blank"
              rel="noopener"
            >
              View this diagram on GitHub (new tab)
            </a>
          </p>
          <details key={'text-' + selectedDiagram.id}>
            <summary>Text version</summary>
            <ul>
              {selectedDiagram.edges.map(({ id, from, to, note }) => (
                <li key={id}>
                  {from} {selectedDiagram.relationship} {to}
                  {note && ' (' + note + ')'}
                </li>
              ))}
            </ul>
          </details>
          <details key={selectedDiagram.id}>
            <summary>Mermaid source</summary>
            <p>
              <a
                href={selectedDiagram.sourceUrl}
                download={selectedDiagram.id + '.mmd'}
              >
                Download Mermaid source
              </a>
            </p>
            <pre>{selectedDiagram.source}</pre>
          </details>
          <figure className="architecture-diagram">
            <img src={selectedDiagram.image} alt={selectedDiagram.alt} />
          </figure>
        </article>
      ) : record ? (
        <article>
          <h2>{record.title}</h2>
          <a href={record.source}>View this decision on GitHub</a>
          {record.body.map((line, index) => {
            if (!line.trim()) return null;
            if (line.startsWith('## '))
              return <h3 key={index}>{line.slice(3)}</h3>;
            return <p key={index}>{renderInline(line, record.source)}</p>;
          })}
        </article>
      ) : (
        <article>
          <h2>Planned application dependencies</h2>
          <a href={repository + 'docs/portfolio-os/ARCHITECTURE.md'}>
            View the architecture source on GitHub
          </a>
          <figure>
            <figcaption>Direction of each dependency</figcaption>
            <ul className="architecture-edges" role="list">
              {overviewEdges.map(({ id, from, to }) => (
                <li key={id}>
                  <span>{from}</span>
                  <span aria-label="depends on" role="img">
                    →
                  </span>
                  <span>{to}</span>
                </li>
              ))}
            </ul>
          </figure>
          <details>
            <summary>Mermaid source</summary>
            <pre>{diagram}</pre>
          </details>
        </article>
      )}
    </section>
  );
}
