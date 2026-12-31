import { version } from '../../../../package.json';
import { demoProject, portfolio } from '../portfolio/data';
import { artNames, isArt } from './art';
import { followUps, starters } from './chat';
import { home } from './files';
import type { Entry } from './Output';
import type { Call } from './request';
import { savedTheme } from './saved';
import { echo, manual } from './system';
import { isTheme, themeNames, type Theme } from './themes';

/** What a command can read or change in its Terminal */
interface Session {
  cwd: string;
  user: string;
  theme: Theme;
  /** The latest lines, with the one that asks */
  recent: string[];
  setTheme: (theme: Theme) => void;
}

function summary(theme: Theme) {
  const minutes = Math.floor(performance.now() / 60000);
  return [
    ['System', demoProject.title + ' v' + version],
    ['Owner', portfolio.name + ', ' + portfolio.Role],
    ['Shell', 'zsh style, with a snail'],
    ['Theme', theme],
    ['Font', 'Fira Code'],
    ['Window', innerWidth + ' × ' + innerHeight],
    ['Session', minutes ? minutes + ' min' : 'just started'],
    ['Built with', 'React, TypeScript, Vite'],
  ]
    .map((row) => row.join('\t'))
    .join('\n');
}

/** What a catalog command prints, apart from the file commands. */
export function printCommand(
  { command, arg }: Call,
  { cwd, user, theme, recent, setTheme }: Session,
): Partial<Entry> {
  const value = arg.trim().toLowerCase();
  switch (command) {
    case 'echo':
      return echo('echo ' + arg, {
        HOME: home,
        PWD: cwd,
        USER: user,
        SHELL: 'zsh',
        THEME: theme,
      });
    case 'man':
      return manual(arg.trim(), portfolio.Role);
    case 'date':
      return { output: new Date().toString() };
    case 'history':
      return {
        output: recent
          .map((line, i) => String(i + 1).padStart(4) + '  ' + line)
          .join('\n'),
      };
    case 'neofetch':
      return { output: summary(theme) };
    case 'say':
      return { arg: arg.trim() };
    case 'art':
      return !value || isArt(value)
        ? {
            arg: value,
            next: artNames
              .filter((name) => name !== value)
              .slice(0, value ? 3 : undefined)
              .map((name) => ({
                label: 'Draw a ' + name,
                run: 'art ' + name,
              })),
          }
        : {
            output: `There’s no drawing called ${arg.trim()}. Pick one: ${artNames.join(', ')}.`,
            error: true,
            next: [{ label: 'Show the art', run: 'art' }, ...starters],
          };
    case 'theme': {
      if (!value)
        return {
          next: themeNames
            .filter((name) => name !== theme)
            .map((name) => ({ label: 'Use ' + name, run: 'theme ' + name })),
        };
      if (!isTheme(value))
        return {
          output: `There’s no theme called ${arg.trim()}. Pick one: ${themeNames.join(', ')}.`,
          error: true,
          next: [{ label: 'See the themes', run: 'theme' }, ...starters],
        };
      setTheme(value);
      return {
        output:
          `Theme set to ${value}.` +
          (savedTheme.write(value) ? '' : ' It lasts for this page only.'),
      };
    }
    default:
      return { next: followUps[command] };
  }
}
