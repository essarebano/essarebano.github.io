import type { Mood } from './dialogue';

const eyes: Record<Mood, string> = {
  calm: 'o   o',
  bright: '^   ^',
  sleepy: '-   -',
  cozy: 'u   u',
  curious: 'o   O',
  delighted: '>   <',
};
export function portrait(mood: Mood) {
  return [
    '   (o)___(o)',
    `  /  ${eyes[mood]}  \\        _/|`,
    '=-| (o)w(o) |-=   /_  |',
    '   \\_______/       /_/',
    '   /  | |  \\______/',
    '   (__) (__)',
  ].join('\n');
}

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
    for (; rest.length > 28; rest = rest.slice(28)) {
      lines[lines.length - 1] = rest.slice(0, 28);
      lines.push('');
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
