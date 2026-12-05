type WordPart = string | { readonly variable: string };
export type ShellWord = readonly WordPart[];
type RedirectOperator = '<' | '>' | '>>';

export interface ShellRedirect {
  readonly operator: RedirectOperator;
  readonly path: ShellWord;
}

export interface ShellCommand {
  readonly name: ShellWord;
  readonly args: readonly ShellWord[];
  readonly redirects: readonly ShellRedirect[];
}

export interface ShellPipeline {
  readonly commands: readonly ShellCommand[];
  readonly background: boolean;
}

export class ShellSyntaxError extends Error {
  readonly offset: number;

  constructor(message: string, offset: number) {
    super(message);
    this.name = 'ShellSyntaxError';
    this.offset = offset;
  }
}

const sourceLimit = 64 * 1024;
const operators = ['>>', '>', '<', '|', '&', '\n', '\r'] as const;
type Operator = (typeof operators)[number];
type Token =
  | { kind: 'word'; offset: number; word: ShellWord }
  | { kind: Operator | 'end'; offset: number };

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const variableName = /[A-Za-z_][A-Za-z0-9_]*/y;
  let offset = 0;
  while (offset < source.length) {
    const start = offset;
    const operator = operators.find((symbol) =>
      source.startsWith(symbol, offset),
    );
    if (operator) {
      tokens.push({ kind: operator === '\r' ? '\n' : operator, offset });
      offset +=
        operator === '\r' && source[offset + 1] === '\n' ? 2 : operator.length;
      continue;
    }
    if (source[offset].trim() === '') {
      offset++;
      continue;
    }

    const parts: WordPart[] = [];
    let literal = '';
    let quote: '"' | "'" | undefined;
    let quoteOffset = offset;
    while (offset < source.length) {
      const char = source[offset];
      if (!quote && (char.trim() === '' || '|&<>'.includes(char))) break;
      if (char === quote) {
        quote = undefined;
      } else if (!quote && (char === '"' || char === "'")) {
        quote = char;
        quoteOffset = offset;
      } else if (char === '\\' && quote !== "'") {
        if (offset + 1 === source.length)
          throw new ShellSyntaxError(
            'Expected a character after backslash',
            offset,
          );
        const escaped = source[++offset];
        literal += escaped;
        if (escaped === '\r' && source[offset + 1] === '\n')
          literal += source[++offset];
      } else if (char === '$' && quote !== "'") {
        const braced = source[offset + 1] === '{';
        variableName.lastIndex = offset + (braced ? 2 : 1);
        const match = variableName.exec(source);
        if (braced && (!match || source[variableName.lastIndex] !== '}'))
          throw new ShellSyntaxError('Invalid variable expansion', offset);
        if (match) {
          if (literal) parts.push(literal);
          literal = '';
          parts.push({ variable: match[0] });
          offset = variableName.lastIndex + (braced ? 1 : 0);
          continue;
        }
        literal += char;
      } else {
        literal += char;
      }
      offset++;
    }
    if (quote) throw new ShellSyntaxError('Unclosed quote', quoteOffset);
    if (literal) parts.push(literal);
    tokens.push({ kind: 'word', offset: start, word: parts });
  }

  tokens.push({ kind: 'end', offset: source.length });
  return tokens;
}

export function parseShell(source: string): readonly ShellPipeline[] {
  if (
    source.length > sourceLimit ||
    new TextEncoder().encode(source).length > sourceLimit
  )
    throw new ShellSyntaxError('Shell input exceeds 64 KiB', 0);

  const tokens = tokenize(source);
  let cursor = 0;
  const peek = () => tokens[cursor];

  function word(message: string): ShellWord {
    const token = peek();
    if (token.kind !== 'word')
      throw new ShellSyntaxError(message, token.offset);
    cursor++;
    return token.word;
  }

  function command(): ShellCommand {
    const name = word('Expected a command');
    const args: ShellWord[] = [];
    const redirects: ShellRedirect[] = [];
    for (let token = peek(); ; token = peek()) {
      switch (token.kind) {
        case 'word':
          args.push(token.word);
          cursor++;
          break;
        case '<':
        case '>':
        case '>>': {
          const operator = token.kind;
          if (
            redirects.some(
              (redirect) => (redirect.operator === '<') === (operator === '<'),
            )
          )
            throw new ShellSyntaxError('Conflicting redirects', token.offset);
          cursor++;
          redirects.push({ operator, path: word('Expected a redirect path') });
          break;
        }
        default:
          return { name, args, redirects };
      }
    }
  }

  const pipelines: ShellPipeline[] = [];
  while (peek().kind !== 'end') {
    if (peek().kind === '\n') {
      cursor++;
      continue;
    }
    const commands = [command()];
    while (peek().kind === '|') {
      cursor++;
      commands.push(command());
    }
    const background = peek().kind === '&';
    if (background) cursor++;
    const end = peek();
    if (end.kind !== 'end' && end.kind !== '\n')
      throw new ShellSyntaxError(
        'Expected the end of the pipeline',
        end.offset,
      );
    pipelines.push({ commands, background });
  }
  return pipelines;
}

export function expandWord(
  word: ShellWord,
  environment: Readonly<Record<string, string>>,
): string {
  return word
    .map((part) => {
      if (typeof part === 'string') return part;
      return Object.hasOwn(environment, part.variable)
        ? environment[part.variable]
        : '';
    })
    .join('');
}
