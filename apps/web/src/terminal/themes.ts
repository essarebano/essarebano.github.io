export const themes = {
  dracula: 'Violet night, the original',
  nord: 'Cool arctic blue',
  gruvbox: 'Warm and worn in',
  phosphor: 'An old green monitor',
  paper: 'Ink on a light page',
} as const;
export type Theme = keyof typeof themes;
export const themeNames = Object.keys(themes) as Theme[];
export const isTheme = (name: string): name is Theme =>
  Object.hasOwn(themes, name);
