/** Edits between two words, counting swapped neighbours as one mistake. */
function distance(a: string, b: string) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [
    i,
    ...Array<number>(b.length).fill(0),
  ]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1] &&
        a[i - 1] !== a[i - 2]
      )
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  return rows[a.length][b.length];
}

/** The nearest known name to a typo, or null when nothing is close enough. */
export function closest(word: string, names: readonly string[]) {
  const typed = word.toLowerCase();
  if (typed.length < 2 || typed.length > 20) return null;
  const allowed = typed.length > 5 ? 2 : 1;
  let best: string | null = null;
  let least = allowed + 1;
  for (const name of names) {
    // Two-letter names are one edit away from almost everything.
    if (name.length < 3 && typed.length !== name.length) continue;
    const edits = distance(typed, name);
    if (edits > 0 && edits < least) {
      least = edits;
      best = name;
    }
  }
  return best;
}

/** The longest beginning shared by every word. */
export function commonPrefix(words: readonly string[]) {
  let prefix = words[0] ?? '';
  for (const word of words)
    while (!word.startsWith(prefix)) prefix = prefix.slice(0, -1);
  return prefix;
}
