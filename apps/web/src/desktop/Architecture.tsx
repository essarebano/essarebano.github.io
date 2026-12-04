import { useState } from 'react';
import overview from '../../../../docs/portfolio-os/ARCHITECTURE.md?raw';
import './architecture.css';

const repository =
  'https://github.com/essarebano/essarebano.github.io/blob/main/';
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
const arrow = /^\s*(\w+)(?:\[([^\]]+)\])?\s+-->\s+(\w+)(?:\[([^\]]+)\])?\s*$/;
const nodes = new Map<string, string>();
const edges: Array<readonly [string, string]> = [];
for (const line of diagram.split('\n')) {
  const match = arrow.exec(line);
  if (!match) continue;
  const [, from, fromLabel, to, toLabel] = match;
  if (fromLabel) nodes.set(from, fromLabel);
  if (toLabel) nodes.set(to, toLabel);
  edges.push([from, to] as const);
}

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
  const record = records.find(({ path }) => path === selection);

  return (
    <section className="architecture">
      <label className="architecture-picker">
        Document
        <select
          value={selection}
          onChange={(event) => setSelection(event.target.value)}
        >
          <option value="overview">Architecture overview</option>
          {records.map(({ path, title }) => (
            <option key={path} value={path}>
              {title}
            </option>
          ))}
        </select>
      </label>
      {record ? (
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
              {edges.map(([from, to]) => (
                <li key={from + '-' + to}>
                  <span>{nodes.get(from) ?? from}</span>
                  <span aria-label="depends on" role="img">
                    →
                  </span>
                  <span>{nodes.get(to) ?? to}</span>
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
