import type { AppWindow } from '@portfolio/runtime';
import { portfolio } from '../portfolio/data';
import { profiles, repository } from '../portfolio/profiles';
import { apps, recoveryLink } from './apps';
import { documentIds, documents, type DocumentId } from './documents';
import type { Command } from './Palette';
import { layouts, themes } from './Settings';
import type { Preferences } from './storage';

/** Everything that the command palette can find, in order. */
export function listCommands({
  windows,
  preferences,
  compact,
  reduceMotion,
  systemReduced,
  launch,
  closeAll,
  openArchitecture,
  openReset,
  changePreferences,
}: {
  windows: readonly AppWindow[];
  preferences: Preferences;
  /** A phone has no window layouts. */
  compact: boolean;
  /** Whether motion is reduced here, and whether the device asks for it */
  reduceMotion: boolean;
  systemReduced: boolean;
  launch: (id: string) => void;
  closeAll: () => void;
  openArchitecture: (doc: DocumentId) => void;
  openReset: () => void;
  changePreferences: (change: Partial<Preferences>) => void;
}): Command[] {
  const running = apps.flatMap(({ id, title }) => {
    const win = windows.find((win) => win.id === id);
    return win ? [{ id, title, minimized: win.minimized }] : [];
  });
  return [
    ...running.map(({ id, title, minimized }) => ({
      group: 'Open windows',
      label: title,
      note: minimized ? 'Minimized' : 'Open',
      run: () => launch(id),
    })),
    ...(running.length
      ? [{ group: 'Open windows', label: 'Close all windows', run: closeAll }]
      : []),
    ...apps
      .filter(({ id }) => !running.some((win) => win.id === id))
      .map(({ id, title }) => ({
        group: 'Apps',
        label: title,
        run: () => launch(id),
      })),
    ...themes.map(([theme, text]) => ({
      group: 'Theme',
      label: text + ' theme',
      note: theme === preferences.theme ? 'Current' : undefined,
      run: () => changePreferences({ theme }),
    })),
    ...(compact ? [] : layouts).map(([layout, text]) => ({
      group: 'Window layout',
      label: text + ' layout',
      note: layout === preferences.layout ? 'Current' : undefined,
      run: () => changePreferences({ layout }),
    })),
    {
      group: 'Settings',
      label: 'Reduce motion',
      note: !reduceMotion
        ? 'Off'
        : !preferences.reduceMotion
          ? 'On, set by your device'
          : 'On',
      // Turning it off also overrides the device.
      run: () =>
        changePreferences({
          reduceMotion: !reduceMotion,
          animate: reduceMotion && systemReduced,
        }),
    },
    {
      group: 'Settings',
      label: 'Reset this desktop…',
      run: openReset,
    },
    ...[
      {
        label: 'Source on GitHub',
        href: repository.home,
      },
      { label: 'Storybook', href: '/storybook/' },
      ...['profile', 'projects', 'terminal'].map((id) =>
        recoveryLink(id, false)!,
      ),
    ].map(({ label, href }) => ({
      group: 'Links',
      label: label + ' (new tab)',
      href,
      newTab: true,
    })),
    { group: 'Links', label: 'Back to office', href: '/' },
    // The group’s name also finds them, so “contact” works as a search.
    ...(portfolio.email
      ? [
          {
            group: 'Contact',
            label: 'Send me an email',
            href: 'mailto:' + portfolio.email,
          },
        ]
      : []),
    ...Object.entries(profiles).map(([name, href]) => ({
      group: 'Contact',
      label: name + ' (new tab)',
      href,
      newTab: true,
    })),
    ...documentIds.map((doc) => ({
      group: 'Architecture documents',
      label: documents[doc],
      run: () => openArchitecture(doc),
    })),
  ];
}
