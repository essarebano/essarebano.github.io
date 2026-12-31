import type { Meta, StoryObj } from '@storybook/react-vite';
import type { AppWindow } from '@portfolio/runtime';
import { useState, type ReactNode } from 'react';
import '../desktop/desktop.css';
import { MenuBar, StatusBar } from '../desktop/DesktopBars';
import { Startup } from '../desktop/DesktopParts';
import type { Preferences } from '../desktop/storage';
import './workshop.css';

type OpenWindow = Pick<AppWindow, 'id' | 'minimized' | 'maximized' | 'snapped'>;
const open = (id: string, minimized = false): OpenWindow => ({
  id,
  minimized,
  maximized: false,
});

/** A piece of the desktop, with what the last press did below it */
function Corner({
  children,
  last,
  compact = false,
}: {
  children: ReactNode;
  last: string;
  compact?: boolean;
}) {
  return (
    <>
      <div
        className="desk shop-frame shop-corner"
        data-compact={compact || undefined}
      >
        {children}
      </div>
      <p role="status">Last: {last}</p>
    </>
  );
}

const meta = {
  title: 'Desktop/Bars',
  tags: ['!autodocs'],
  // Their tables are at the end of the page.
  component: MenuBar,
  subcomponents: { StatusBar, Startup },
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj;

function Bar({ compact = false }: { compact?: boolean }) {
  const [last, setLast] = useState('nothing yet');
  const [preferences, setPreferences] = useState<
    Pick<Preferences, 'theme' | 'layout'>
  >({ theme: 'auto', layout: 'floating' });
  const [win, setWin] = useState(open('projects'));
  return (
    <Corner last={last} compact={compact}>
      <MenuBar
        windows={[open('profile', true), win]}
        active={win}
        compact={compact}
        fullScreen={compact}
        preferences={preferences}
        change={(change) => {
          setPreferences({ ...preferences, ...change });
          setLast('change ' + Object.values(change).join(' '));
        }}
        launch={(id) => setLast('open ' + id)}
        home={() => setLast('home')}
        close={(id) => setLast('close ' + id)}
        closeAll={() => setLast('close all')}
        showDesktop={() => setLast('show desktop')}
        adjust={(operation) => setLast(operation)}
        snap={(target) => {
          setWin(
            target === 'full'
              ? { ...win, maximized: true }
              : { ...win, maximized: false, snapped: target },
          );
          setLast('snap ' + target);
        }}
        restore={() => {
          setWin(open('projects'));
          setLast('restore');
        }}
        search={() => setLast('commands')}
      />
      <div className="desk-area" />
    </Corner>
  );
}
export const Menus: Story = {
  name: 'Menu bar',
  render: () => <Bar />,
};
export const PhoneMenus: Story = {
  name: 'Menu bar on a phone',
  render: () => <Bar compact />,
};

function Status({
  windows,
  fullScreen = false,
  motionHeld = false,
  notice = '',
  warning = false,
}: {
  windows: OpenWindow[];
  fullScreen?: boolean;
  motionHeld?: boolean;
  notice?: string;
  warning?: boolean;
}) {
  const [last, setLast] = useState('nothing yet');
  return (
    <Corner last={last}>
      <div className="desk-area" />
      <StatusBar
        windows={windows}
        active={windows.filter((win) => !win.minimized).at(-1)}
        switcher
        fullScreen={fullScreen}
        motionHeld={motionHeld}
        notice={notice}
        warning={warning}
        launch={(id) => setLast('open ' + id)}
        minimize={(id) => setLast('minimize ' + id)}
        // The desktop keeps the focus on a second press. Nothing moves here.
        onMouseDown={() => {}}
      />
    </Corner>
  );
}
export const OpenApps: Story = {
  name: 'Open apps',
  render: () => (
    <Status
      windows={[open('files'), open('profile', true), open('projects')]}
    />
  ),
};
export const NothingOpen: Story = {
  name: 'Nothing open',
  render: () => <Status windows={[]} motionHeld />,
};
export const Notices: Story = {
  render: () => (
    <Status windows={[]} fullScreen notice="Desktop reset." warning />
  ),
};

function Start({ theme }: { theme: 'light' | 'dark' }) {
  const [last, setLast] = useState('nothing yet');
  return (
    <>
      <div className="shop-frame shop-corner">
        <Startup theme={theme} skip={() => setLast('skip')} />
      </div>
      <p role="status">Last: {last}</p>
    </>
  );
}
export const FirstVisit: Story = {
  name: 'Startup',
  render: () => <Start theme="dark" />,
};
