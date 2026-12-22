export interface DiagramLink {
  from: string;
  to: string;
  note?: string;
}

/** Reads the Mermaid used in docs/portfolio-os/diagrams: one connection on a
 * line, solid arrows, and a quoted label on every dotted arrow. */
export function readDiagram(source: string) {
  const labels = new Map<string, string>();
  const links: DiagramLink[] = [];

  function readNode(expression: string) {
    const match = /^\s*(\w+)(?:\[\(?"?(.*?)"?\)?\])?\s*$/.exec(expression);
    if (!match) return;
    const [, id, label] = match;
    if (label) labels.set(id, label);
    else if (!labels.has(id)) labels.set(id, id);
    return id;
  }

  const [, ...lines] = source.split('\n');
  for (const line of lines) {
    if (!line.trim()) continue;
    const [start, note, end] = line.split(
      /\s+-->\s+|\s+-\.\s+"([^"]+)"\s+\.->\s+/,
    );
    const from = readNode(start);
    const to = end && readNode(end);
    if (!from || (end && !to)) throw new Error('Unknown diagram line: ' + line);
    if (to) links.push({ from, to, note });
  }
  return { labels, links };
}
