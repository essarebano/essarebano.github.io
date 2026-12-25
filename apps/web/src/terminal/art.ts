// Drawn for this terminal. Keep each piece within 34 columns so it fits a phone.
export const gallery = {
  computer: [
    '   .----------------.',
    '   | .------------. |',
    '   | | guest ~ %_ | |',
    '   | |            | |',
    '   | |            | |',
    "   | '------------' |",
    '   |        ::::  = |',
    "   '-.------------.-'",
    ' .---^------------^---.',
    ' | :::::::::::::  ::: |',
    " '--------------------'",
  ],
  coffee: [
    '      )  (',
    '     (    )  )',
    '      )  (  (',
    '   .-----------.',
    '   |           |--.',
    '   |  one more |  |',
    '   |  commit   |  |',
    "   |           |--'",
    '    \\_________/',
    '  \\_____________/',
  ],
  snail: [
    '                 o  o',
    '     .-"""-.      \\/',
    '    / .---. \\    (  )',
    '   | / .-. \\ |    )(',
    "   | \\ '-' / |   / /",
    "    \\ '---' /___/ /",
    "  __/'-----'_____/",
    ' ~~~~~~~~~~~~~~~~~~~~~',
  ],
  rocket: [
    '        /\\',
    '       /  \\        .',
    '      | () |   +',
    '      |    |',
    '      | v  |        +',
    '     /| .  |\\',
    '    /_|_.__|_\\   .',
    '       \\||/',
    '        )(',
    '       (  )',
    "        ''",
  ],
  palm: [
    '      __ _  _ __',
    "   .-'  \\ \\/ /  '-.",
    "  /  .-'-_||_-'-.  \\",
    " /_-'   / || \\   '-_\\",
    '       /  ||  \\',
    '          ||',
    '          \\\\',
    '           ||        .',
    '   ~  ~    ||   ~  ~   ~',
    ' ~~~~~~~~~/__\\~~~~~~~~~~~',
  ],
  train: [
    '                   (  )  ( )',
    '                 (  )',
    '   ______ ____   ||',
    '  | [] [] |  |___||___.',
    '  |       |  |        |>',
    '  |_______|__|________|_\\',
    '    (o)(o)   (O)(O)  (o)',
    ' ==========================',
  ],
} satisfies Record<string, string[]>;
export type ArtName = keyof typeof gallery;
export const artNames = Object.keys(gallery) as ArtName[];
export const isArt = (name: string): name is ArtName =>
  Object.hasOwn(gallery, name);

/** The snail in the shell, with a speech bubble wrapped to fit a phone. */
export function say(text: string) {
  const lines = [''];
  for (const word of (text.trim() || 'Take your time.').split(/\s+/)) {
    let rest = word;
    if (lines.at(-1) && lines.at(-1)!.length + 1 + rest.length > 28)
      lines.push('');
    while (rest.length > 28) {
      // An emoji is two units long. Move it to the next line instead of
      // cutting it in half.
      const end = /[\uD800-\uDBFF]/.test(rest[27]) ? 27 : 28;
      lines[lines.length - 1] = rest.slice(0, end);
      lines.push('');
      rest = rest.slice(end);
    }
    lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + rest;
  }
  const size = Math.max(...lines.map((line) => line.length));
  return [
    ' .' + '-'.repeat(size + 2) + '.',
    ...lines.map((line) => ' | ' + line.padEnd(size) + ' |'),
    " '" + '-'.repeat(size + 2) + "'",
    '                \\',
    ...gallery.snail,
  ].join('\n');
}
