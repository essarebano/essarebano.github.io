export interface Run<Role extends string = string> {
  role: Role;
  text: string;
}

/** A grid of characters where each one has a role that the theme colors. */
export function canvas<Role extends string>(
  width: number,
  height: number,
  ground: Role,
  /** Spaces join the run before them, which keeps the markup small. Turn this
   * off for roles with a background. */
  loose = true,
) {
  const glyphs = Array.from({ length: height }, () =>
    Array<string>(width).fill(' '),
  );
  const roles = Array.from({ length: height }, () =>
    Array<Role>(width).fill(ground),
  );
  return {
    /** Draws a character. With `behind`, only where nothing is drawn yet. */
    put(x: number, y: number, glyph: string, role: Role, behind = false) {
      if (x < 0 || x >= width || y < 0 || y >= height) return;
      if (behind && glyphs[y][x] !== ' ') return;
      glyphs[y][x] = glyph;
      roles[y][x] = role;
    },
    runs: () =>
      glyphs.map((line, y) => {
        const runs: Run<Role>[] = [];
        line.forEach((glyph, x) => {
          const last = runs.at(-1);
          if (last && ((loose && glyph === ' ') || roles[y][x] === last.role))
            last.text += glyph;
          else runs.push({ role: roles[y][x], text: glyph });
        });
        return runs;
      }),
  };
}
