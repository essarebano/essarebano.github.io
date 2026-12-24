// Draw docs/portfolio-os/diagrams/*.svg from the Mermaid source beside them.
// Run `pnpm diagrams` after changing a source. A new box or arrow also needs a
// place in the layouts below. Rendering stops until every one has a place.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readDiagram } from '../apps/web/src/desktop/diagram-source.ts';

export const folder = resolve(
  import.meta.dirname,
  '../docs/portfolio-os/diagrams',
);

const ink = '#192633',
  paper = '#fffdf4',
  fill = '#e0e9e6';
const fontSize = 15,
  lineHeight = 19;

// A box sits at [column, row], with an optional last column.
// An arrow leaves and enters by a side: t, r, b or l, then a shift from its
// middle. Lanes are the turns in between, alternating between y and x.
const layouts = {
  system: {
    title: 'Portfolio OS system diagram',
    box: [160, 62],
    gaps: [28, 28, 28],
    rowGap: 44,
    margin: 36,
    nodes: {
      Visitor: [1, 0],
      Markdown: [3, 0],
      Office: [0, 1],
      Pages: [2, 1],
      Build: [3, 1],
      Desktop: [1, 2],
      Apps: [2, 2],
      UI: [0, 3],
      Runtime: [1, 3],
      FileApps: [2, 3],
      Terminal: [3, 3],
      Settings: [0, 4],
      Zustand: [1, 4],
      Files: [2, 4],
      Handler: [3, 4],
      DB: [1, 5],
      Adapter: [2, 5],
      Commands: [3, 5],
    },
    arrows: ({ lane, right }) => ({
      'Visitor Office': ['l', 't'],
      'Visitor Pages': ['r', 't'],
      'Visitor Terminal': ['t', 'r -12', 16, right(22)],
      'Office Desktop': ['b', 'l'],
      'Desktop UI': ['b', 't', lane(2)],
      'Desktop FileApps': ['b', 't', lane(2)],
      'Desktop Terminal': ['b', 't -30', lane(2)],
      'Desktop Settings': ['b', 'l', lane(2), 14],
      'Terminal Commands': ['r 12', 'r', right(12)],
      'Build Apps': ['b -30', 'r'],
    }),
  },
  'build-and-release': {
    title: 'Build and release workflow',
    box: [252, 88],
    gaps: [40],
    rowGap: 34,
    margin: 16,
    nodes: {
      Checkout: [0, 0],
      PR: [0, 1],
      Fast: [0, 2],
      Build: [1, 2],
      Browser: [1, 3],
      Gate: [0, 4],
      Review: [0, 5],
      Main: [0, 6],
      Archive: [0, 7],
      Approval: [0, 8],
      Pages: [0, 9],
      Smoke: [0, 10],
    },
    arrows: ({ between, row }) => ({
      'PR Build': ['r', 't'],
      'Browser Gate': ['b', 'r'],
      'Archive Pages': ['r', 'r', between(0) + 40],
      'Archive Pages label': [between(0) + 40, row(8)],
    }),
  },
  'issue-dependencies': {
    title: 'Issue dependencies',
    box: [184, 104],
    gaps: [36, 132, 36, 36, 36],
    rowGap: 46,
    margin: 20,
    nodes: {
      Custom404: [0, 0],
      Content: [1, 0],
      Desktop: [2, 0],
      Release: [0, 1],
      Sessions: [1, 1],
      VFS: [2, 1],
      Tiling: [1, 2],
      Editor: [2, 2],
      Parser: [3, 2],
      Shell: [3, 3],
      Concept: [5, 3],
      Jobs: [3, 4],
      Explorer: [4, 4],
      Simulation: [5, 4],
      Acceptance: [0, 5, 5],
    },
    arrows: ({ lane, between, row }) => ({
      'Content Release': ['b -40', 't 40', lane(0)],
      'Desktop Sessions': ['b -40', 't 40', lane(0)],
      'Desktop Explorer': ['r', 't'],
      'Sessions VFS label': [between(1), row(1)],
      'VFS Tiling': ['b -40', 't 40', lane(1)],
      'VFS Parser': ['r', 't'],
      'Editor Shell': ['b 40', 'l'],
    }),
  },
};

const escape = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');

function wrap(text, width) {
  // A generous average, so wide system fonts stay inside the box too.
  const most = Math.floor((width - 14) / (fontSize * 0.58));
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = (lines.at(-1) + ' ' + word).trim();
    if (next.length <= most || !lines.at(-1)) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
}

function drawText(lines, x, y, attributes = '') {
  const first = y - ((lines.length - 1) * lineHeight) / 2 + fontSize * 0.35;
  return `<text x="${x}"${attributes}>${lines
    .map(
      (line, i) =>
        `<tspan x="${x}" y="${+(first + i * lineHeight).toFixed(2)}">${escape(line)}</tspan>`,
    )
    .join('')}</text>`;
}

export function renderDiagram(name, source) {
  const layout = layouts[name];
  const { labels, links } = readDiagram(source);
  const {
    box: [w, h],
    gaps,
    rowGap,
    margin,
    marginRight = margin,
  } = layout;
  const columns = [margin];
  for (const gap of gaps) columns.push(columns.at(-1) + w + gap);
  const inner = columns.at(-1) + w;
  const top = 32;
  const rows = 1 + Math.max(...Object.values(layout.nodes).map(([, r]) => r));
  const width = inner + marginRight;
  const height = top * 2 + rows * h + (rows - 1) * rowGap;
  const rowTop = (row) => top + row * (h + rowGap);
  const arrows = layout.arrows({
    lane: (row) => rowTop(row) + h + rowGap / 2,
    row: (row) => rowTop(row) + h / 2,
    right: (shift) => inner + shift,
    between: (column) => columns[column] + w + gaps[column] / 2,
  });

  const missing = [
    ...[...labels.keys()].filter((id) => !(id in layout.nodes)),
    ...Object.keys(layout.nodes).filter((id) => !labels.has(id)),
    ...Object.keys(arrows).filter(
      (key) => !links.some(({ from, to }) => key.startsWith(`${from} ${to}`)),
    ),
  ];
  if (missing.length)
    throw new Error(
      `${name}: the layout and the source differ at ${missing.join(', ')}`,
    );

  const boxes = Object.fromEntries(
    Object.entries(layout.nodes).map(([id, [column, row, last = column]]) => {
      const x = columns[column];
      return [
        id,
        { column, row, last, x, y: rowTop(row), w: columns[last] + w - x },
      ];
    }),
  );
  function edge({ x, y, w }, spec, fallbackX) {
    const [side, shift = '0'] = spec.split(' ');
    const vertical = side === 't' || side === 'b';
    return {
      vertical,
      x: vertical
        ? (fallbackX ?? x + w / 2 + Number(shift))
        : side === 'l'
          ? x
          : x + w,
      y: vertical ? (side === 't' ? y : y + h) : y + h / 2 + Number(shift),
    };
  }
  function route({ from, to }) {
    const a = boxes[from],
      b = boxes[to];
    const [out, into, ...lanes] = arrows[`${from} ${to}`] ?? [];
    let start, end;
    if (out) {
      start = edge(a, out);
      end = edge(b, into);
    } else if (a.row === b.row && Math.abs(a.column - b.column) === 1) {
      start = edge(a, a.column < b.column ? 'r' : 'l');
      end = edge(b, a.column < b.column ? 'l' : 'r');
    } else if (a.row < b.row && a.column >= b.column && a.column <= b.last) {
      start = edge(a, 'b');
      end = edge(b, 't', start.x);
    } else throw new Error(`${name}: ${from} to ${to} needs a route`);
    const points = [[start.x, start.y]];
    let vertical = start.vertical;
    function turn(value) {
      const [x, y] = points.at(-1);
      points.push(vertical ? [x, value] : [value, y]);
      vertical = !vertical;
    }
    lanes.forEach(turn);
    turn(vertical ? end.y : end.x);
    points.push([end.x, end.y]);
    const path = points.filter(
      ([x, y], i) => !i || x !== points[i - 1][0] || y !== points[i - 1][1],
    );
    if (
      path.some(
        ([x, y], i) => i && x !== path[i - 1][0] && y !== path[i - 1][1],
      )
    )
      throw new Error(`${name}: ${from} to ${to} has a slanted line`);
    return 'M' + path.map((point) => point.join(' ')).join('L');
  }

  const lines = links.map(
    (link) =>
      `<path data-from="${link.from}" data-to="${link.to}"${link.note ? ' stroke-dasharray="5 4"' : ''} d="${route(link)}"/>`,
  );
  const notes = links
    .filter(({ note }) => note)
    .map(({ from, to, note }) => {
      const place = arrows[`${from} ${to} label`];
      if (!place) throw new Error(`${name}: ${from} to ${to} needs a label`);
      const words = wrap(note, 116);
      const tall = words.length * lineHeight + 4;
      return (
        `<rect x="${place[0] - 50}" y="${place[1] - tall / 2}" width="100" height="${tall}" fill="${paper}"/>` +
        drawText(words, ...place, ' font-style="italic"')
      );
    });
  const shapes = Object.entries(boxes).map(([id, { x, y, w }]) => {
    const words = labels
      .get(id)
      .split(' · ')
      .flatMap((part) => wrap(part, w));
    if (words.length * lineHeight > h)
      throw new Error(`${name}: the text of ${id} does not fit its box`);
    const store = new RegExp(`\\b${id}\\[\\(`).test(source);
    return (
      `<rect x="${x}" y="${y}" width="${w}" height="${h}"${store ? ' rx="16"' : ''} fill="${fill}" stroke="${ink}" stroke-width="1.5"/>` +
      drawText(words, x + w / 2, y + h / 2, ` data-node="${id}"`)
    );
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="system-ui, sans-serif" font-size="${fontSize}" text-anchor="middle" fill="${ink}">
<title>${layout.title}</title>
<defs><marker id="arrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8z" fill="${ink}"/></marker></defs>
<rect width="${width}" height="${height}" fill="${paper}"/>
<g fill="none" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round" marker-end="url(#arrow)">
${lines.join('\n')}
</g>
${[...notes, ...shapes].join('\n')}
</svg>
`;
}

export const diagramNames = Object.keys(layouts);

if (process.argv[1] === fileURLToPath(import.meta.url))
  for (const name of diagramNames)
    writeFileSync(
      resolve(folder, name + '.svg'),
      renderDiagram(name, readFileSync(resolve(folder, name + '.mmd'), 'utf8')),
    );
