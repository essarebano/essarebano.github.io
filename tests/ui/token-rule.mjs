// The token rule. Shared colors and numbers come from packages/ui/src/tokens.css.
// docs/portfolio-os/DESIGN.md#the-token-rule explains it.

// Drawings keep palettes of their own, but each color has a name.
const drawn = /#sky|#scene|\[data-time=.*#login|data-terminal-theme|\.hamster/;
// Letters drawn as pictures, and motion that belongs to a picture.
const lettersAsArt = /\.(?:ascii|globe|hands|hamster)\b|#login time/;
const livingArt = /#sky|\.steam|#markers/;
const fadingArt = /data-time=|#sky|^(?:from|to|[\d%,\s]+)$/;

const length = /(?<![\w.#-])-?\d*\.?\d+(?:px|r?em)\b/g;
const textLength = /(?<![\w.#-])-?\d*\.?\d+(?:px|rem)\b/g;
const time = /(?<![\w.#-])-?\d*\.?\d+m?s\b/g;
const bare = /(?<![\w.#-])\d*\.?\d+(?![\w.%-])/g;
const color =
  /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\([^)]*\)|(?<![\w-])(?:black|white|gr[ae]y|silver|red|green|blue|yellow|orange|pink|purple|brown|gold|navy|teal|cream)(?![\w-])/gi;

/** Which token family a property belongs to, and the values it may not spell out. */
const families = [
  [/^(?:padding|margin|gap|row-gap|column-gap|scroll-)/, 'space', textLength],
  [/^border.*radius$/, 'radius', /(?<![\w.-])\d*\.?\d+(?:px|r?em|%)/g],
  [/^(?:border|outline)/, 'line', textLength],
  [/^(?:box-shadow|text-shadow|filter)$/, 'line', textLength],
  [/^(?:(?:min|max)-)?(?:width|height)$|^flex/, 'size', textLength],
  [/^grid-(?:template|auto)/, 'size', textLength],
  [/^font-size$/, 'type', length, lettersAsArt],
  [/^font$/, 'type', length, lettersAsArt],
  [/^font$/, 'weight', /(?<![\w.])\d00\b/g, lettersAsArt],
  [/^font$/, 'leading', /(?<=\/\s*)\d*\.?\d+(?![\w.%])/g, lettersAsArt],
  [/^font-weight$/, 'weight', bare],
  [/^line-height$/, 'leading', bare, lettersAsArt],
  [/^opacity$/, 'opacity', bare, fadingArt],
  [/^(?:transition|animation)/, 'motion', time, livingArt],
  [/^z-index$/, 'layer', bare],
];

const amount = (value) => {
  const number = Math.abs(parseFloat(value));
  if (/rem$|em$/.test(value)) return number * 16;
  if (/\ds$/.test(value)) return number * 1000;
  return number;
};

/** The numbers in tokens.css as pixels or milliseconds, and the colors. */
function readTokens(css) {
  const values = new Map();
  for (const [, name, value] of css.matchAll(/(--[\w-]+):\s*([^;{}]+);/g))
    if (!values.has(name)) values.set(name, value.trim());
  const numbers = [];
  const colors = new Map();
  for (const [name, value] of values) {
    const units = /^calc\(([\d.]+) \* var\(--unit\)\)$/.exec(value)?.[1];
    if (units || value === 'var(--unit)')
      numbers.push([name, Number(units ?? 1) * 4]);
    else if (/^[\d.]+(?:px|rem|ms|s|%)?$/.test(value))
      numbers.push([name, amount(value)]);
    else if (/^#/.test(value))
      colors.set(value, [...(colors.get(value) ?? []), name]);
  }
  return { names: new Set(values.keys()), numbers, colors };
}

/** Every declaration with its selector and line, also in nested rules. */
function* declarations(css) {
  // Blanks out comments. A string such as './*.tsx' does not start one.
  const text = css.replace(
    /(["'])(?:\\[^]|(?!\1)[^])*\1|\/\*[^]*?\*\//g,
    (all) => (all.startsWith('/*') ? all.replace(/\S/g, ' ') : all),
  );
  const open = [];
  let start = 0;
  let line = 1;
  let quote = '';
  let round = 0;
  for (let i = 0; i < text.length; i++) {
    const at = text[i];
    if (at === '\n') line++;
    if (quote) {
      if (at === '\\') i++;
      else if (at === quote) quote = '';
    } else if (at === '"' || at === "'") quote = at;
    else if (at === '(') round++;
    else if (at === ')') round--;
    else if (!round && '{};'.includes(at)) {
      const part = text.slice(start, i).trim();
      const rule = open.findLast((name) => !name.startsWith('@')) ?? '';
      if (at === '{') open.push(part.replace(/\s+/g, ' '));
      else if (open.length && !/^@font-face/.test(open.at(-1))) {
        const colon = part.indexOf(':');
        if (colon > 0)
          yield {
            selector: rule,
            property: part.slice(0, colon).trim(),
            value: part.slice(colon + 1).trim(),
            line: line - part.split('\n').length + 1,
          };
      }
      if (at === '}') open.pop();
      start = i + 1;
    }
  }
}

function advice(family, value, numbers) {
  const steps = numbers
    .filter(([name]) => name.startsWith(`--${family}`))
    .sort((a, b) => a[1] - b[1]);
  const size = amount(value);
  const same = steps.find(([, step]) => step === size);
  if (same) return `Use ${same[0]}.`;
  const below = steps.findLast(([, step]) => step < size)?.[0];
  const above = steps.find(([, step]) => step > size)?.[0];
  return `Use ${[below, above].filter(Boolean).join(' or ')}.`;
}

/** Values in a stylesheet that should be tokens, each with the one to use. */
export function findStrays(css, tokensCss) {
  const { names, numbers, colors } = readTokens(tokensCss);
  const known = new Set(names);
  const all = [...declarations(css)];
  for (const { property } of all)
    if (property.startsWith('--')) known.add(property);

  const strays = [];
  for (const { selector, property, value, line } of all) {
    const report = (found, help) =>
      strays.push(`${line} ${selector} { ${property}: ${found} } ${help}`);
    const own = property.startsWith('--');

    // A mask uses black for its shape. Addresses can contain anything.
    if (!/^mask/.test(property) && !(own && drawn.test(selector)))
      for (const [found] of value
        .replace(/url\([^)]*\)|var\([^)]*\)/g, '')
        .matchAll(color))
        report(
          found,
          `Use ${colors.get(found.toLowerCase())?.join(' or ') ?? 'a color token'}.`,
        );

    // Without a fallback, a misspelled name silently does nothing.
    for (const [found, name] of value.matchAll(/var\((--[\w-]+)\)/g))
      if (!known.has(name)) report(found, 'No such token.');

    if (own) continue;
    for (const [properties, family, pattern, art] of families) {
      if (!properties.test(property) || art?.test(selector)) continue;
      // Rounding to a whole pixel is not a size.
      for (const [found] of value
        .replace(/, 1px\)/g, ')')
        .replace(/var\([^)]*\)/g, 'token')
        .matchAll(pattern)) {
        const size = amount(found);
        if (!size || (family === 'opacity' && size === 1)) continue;
        // Widths and heights belong to one piece, unless a token has the same.
        if (
          family === 'size' &&
          !numbers.some(([name, step]) => /^--size/.test(name) && step === size)
        )
          continue;
        report(found, advice(family, found, numbers));
      }
    }
  }
  return strays;
}
