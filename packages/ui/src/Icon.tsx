// Original pictograms on the logo's 16-pixel grid. Show them at 32 or 64px so
// each pixel stays whole. The containing shortcut supplies the name.
const colors = {
  k: '#192633',
  e: 'var(--icon-edge, #192633)',
  p: '#fffdf4',
  b: '#90c8eb',
  s: '#6fa4cb',
  g: '#ffd077',
  o: '#ed9c57',
  m: '#99e7c5',
};
const artwork = {
  terminal: `
................
................
eeeeeeeeeeeeeeee
eppppppppppppppe
eeeeeeeeeeeeeeee
ekkkkkkkkkkkkkke
ekkmkkkkkkkkkkke
ekkkmkkkkkkkkkke
ekkkkmkkkkkkkkke
ekkkmkkkkkkkkkke
ekkmkkmmmmkkkkke
ekkkkkkkkkkkkkke
ekkkkkkkkkkkkkke
eeeeeeeeeeeeeeee
................
................`,
  profile: `
................
................
kkkkkkkkkkkkkkkk
kppppppppppppppk
kpppggpppppppppk
kpppggppkkkkkkpk
kpppggpppppppppk
kppppppppppppppk
kppbbbbpkkkkkkpk
kpbbbbbbpppppppk
kpbbbbbbpkkkpppk
kpbbbbbbpppppppk
kppppppppppppppk
kkkkkkkkkkkkkkkk
................
................`,
  projects: `
................
................
.....kkkkkk.....
.....kppppk.....
kkkkkkkkkkkkkkkk
kooooooooooooook
kooooooooooooook
kooooooooooooook
kkooookkkkooookk
kgkkkkkppkkkkkgk
kggggggppkgggggk
kgggggkkkkgggggk
kggggggggggggggk
kggggggggggggggk
kkkkkkkkkkkkkkkk
................`,
  files: `
................
................
kkkkkkk.........
ksssssskkkkkkkkk
kssssssssssssssk
ksppppppppppppsk
ksppppppppppppsk
kkkkkkkkkkkkkkkk
kbbbbbbbbbbbbbbk
kbbbbbbbbbbbbbbk
kbbbbbbbbbbbbbbk
kbbbbbbbbbbbbbbk
kbbbbbbbbbbbbbbk
kkkkkkkkkkkkkkkk
................
................`,
  file: `
..kkkkkkkkk.....
..kpppppppkk....
..kpppppppkbk...
..kpppppppkbbk..
..kpppppppkkkk..
..kppppppppppk..
..kpkkkkkkkkpk..
..kppppppppppk..
..kpkkkkkkkkpk..
..kppppppppppk..
..kpkkkkkkkkpk..
..kppppppppppk..
..kpkkkkkppppk..
..kppppppppppk..
..kkkkkkkkkkkk..
................`,
  editor: `
..kkkkkkkkk.....
..kpppppppkk....
..kpppppppkbk...
..kpppppppkkkk..
..kpkkkkkpppkkk.
..kppppppppkgogk
..kpkkkkppkgggok
..kpppppppkgggk.
..kpkkkppkgggk..
..kpppppkgggkk..
..kpppppkggkpk..
..kpppppkkkppk..
..kppppppppppk..
..kkkkkkkkkkkk..
................
................`,
  architecture: `
.....kkkkkk.....
.....kppppk.....
.....kppppk.....
.....kppppk.....
.....kkkkkk.....
.......ee.......
.......ee.......
..eeeeeeeeeeee..
..ee........ee..
..ee........ee..
kkkkkk....kkkkkk
kbbbbk....kggggk
kbbbbk....kggggk
kbbbbk....kggggk
kkkkkk....kkkkkk
................`,
  settings: `
kkkkkkkkkkkkkkkk
kppppppppppppppk
kpppkkkppppppppk
kpppkbkppppppppk
kpkkkbkkkkkkkkpk
kpppkkkppppppppk
kppppppppkkkpppk
kppppppppkbkpppk
kpkkkkkkkkbkkkpk
kppppppppkkkpppk
kppkkkpppppppppk
kppkbkpppppppppk
kpkkbkkkkkkkkkpk
kppkkkpppppppppk
kppppppppppppppk
kkkkkkkkkkkkkkkk`,
  search: `
................
....eeeeee......
...eeeeeeee.....
..ee......ee....
.ee........ee...
.ee........ee...
.ee........ee...
.ee........ee...
.ee........ee...
..ee......ee....
...eeeeeeeee....
....eeeeeeeee...
..........eeee..
...........eeee.
............ee..
................`,
};
export type IconName = keyof typeof artwork;
export const iconNames = Object.keys(artwork) as IconName[];

/** One path for each color, so neighboring pixels leave no seams. */
const shapes = (art: string) => {
  const paths = new Map<string, string>();
  art
    .trim()
    .split('\n')
    .forEach((row, y) => {
      for (const { 0: run, 1: key, index: x } of row.matchAll(/([a-z])\1*/g)) {
        const color = colors[key as keyof typeof colors];
        paths.set(
          color,
          (paths.get(color) ?? '') +
            `M${x} ${y}h${run.length}v1h-${run.length}z`,
        );
      }
    });
  return [...paths];
};
const drawn = Object.fromEntries(
  Object.entries(artwork).map(([name, art]) => [name, shapes(art)]),
) as Record<IconName, [string, string][]>;

/** Decorative artwork that fills the box around it. */
export function Icon({
  name,
}: {
  /** The drawing. Each app has one, and file and search are for controls. */
  name: IconName;
}) {
  return (
    <svg
      aria-hidden="true"
      className={'app-icon app-icon-' + name}
      width="100%"
      height="100%"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
    >
      {drawn[name].map(([color, d]) => (
        <path key={color} fill={color} d={d} />
      ))}
    </svg>
  );
}
