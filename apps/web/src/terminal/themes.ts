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

const key = 'portfolio.terminal.theme.v1';
export function readTheme(): Theme {
  try {
    const name = localStorage.getItem(key) ?? '';
    return isTheme(name) ? name : 'dracula';
  } catch {
    return 'dracula';
  }
}
/** Returns false when the choice lasts for this page only. */
export function saveTheme(theme: Theme) {
  try {
    if (theme === 'dracula') localStorage.removeItem(key);
    else localStorage.setItem(key, theme);
    return true;
  } catch {
    return false;
  }
}
