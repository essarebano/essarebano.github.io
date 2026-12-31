import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Menu } from '@portfolio/ui';
import type { AppWindow } from '@portfolio/runtime';
import { useCallback, useState, type ReactNode } from 'react';
import '../desktop/desktop.css';
import {
  DesktopTip,
  DiscardDialog,
  PortfolioLinks,
  StartCard,
  WindowActions,
} from '../desktop/DesktopParts';
import './workshop.css';

/** A piece of the desktop, with what the last press did below it */
function Corner({ children, last }: { children: ReactNode; last: string }) {
  return (
    <>
      <div className="desk shop-frame shop-corner">{children}</div>
      <p role="status">Last: {last}</p>
    </>
  );
}
const opened = (id: string) => 'open ' + id;

const meta = {
  title: 'Desktop/Around the windows',
  tags: ['!autodocs'],
  // Their tables are at the end of the page.
  component: StartCard,
  subcomponents: { PortfolioLinks, DesktopTip, WindowActions, DiscardDialog },
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj;

function Start() {
  const [last, setLast] = useState('nothing yet');
  return (
    <Corner last={last}>
      <div className="desk-area">
        <div className="desk-home">
          <StartCard launch={(id) => setLast(opened(id))} />
        </div>
      </div>
    </Corner>
  );
}
export const StartHere: Story = {
  name: 'Start here',
  render: () => <Start />,
};

function Links() {
  const [last, setLast] = useState('nothing yet');
  const launch = (id: string) => setLast(opened(id));
  return (
    <Corner last={last}>
      <header className="desk-menu">
        <Menu label="Portfolio">
          <PortfolioLinks menu launch={launch} />
        </Menu>
      </header>
      <div className="desk-area" />
      <footer className="desk-status">
        <PortfolioLinks launch={launch} />
      </footer>
    </Corner>
  );
}
export const QuickLinks: Story = {
  name: 'Quick links',
  render: () => <Links />,
};

/** The two things that a visitor does to finish the tips */
function Tips() {
  const [windows, setWindows] = useState<Pick<AppWindow, 'snapped'>[]>([]);
  const [searched, setSearched] = useState(false);
  const [open, setOpen] = useState(true);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <div className="desk shop-frame shop-corner">
        <div className="desk-area">
          {open && (
            <DesktopTip
              windows={windows.map((win) => ({ ...win, maximized: false }))}
              searched={searched}
              close={close}
            />
          )}
        </div>
      </div>
      <div className="shop-bar">
        <Button
          disabled={!open || windows.length > 0}
          onClick={() => setWindows([{ snapped: 'left' }])}
        >
          Snap a window
        </Button>
        <Button disabled={!open} onClick={() => setSearched(true)}>
          Use Commands
        </Button>
        <Button
          disabled={open}
          onClick={() => {
            setWindows([]);
            setSearched(false);
            setOpen(true);
          }}
        >
          Start again
        </Button>
      </div>
    </>
  );
}
export const DesktopTips: Story = {
  name: 'Desktop tips',
  render: () => <Tips />,
};

function Actions() {
  const [win, setWin] = useState<Pick<AppWindow, 'snapped' | 'maximized'>>({
    maximized: false,
  });
  const [last, setLast] = useState('nothing yet');
  return (
    <Corner last={last}>
      <header className="desk-menu">
        <Menu label="Window">
          <WindowActions
            win={win}
            title="Sample window"
            adjust={setLast}
            snap={(target) => {
              setWin(
                target === 'full'
                  ? { maximized: true }
                  : { maximized: false, snapped: target },
              );
              setLast('snap ' + target);
            }}
            restore={() => {
              setWin({ maximized: false });
              setLast('restore');
            }}
          />
        </Menu>
      </header>
    </Corner>
  );
}
export const WindowMenu: Story = {
  name: 'Window menu',
  render: () => <Actions />,
};

function Discard() {
  const [asking, setAsking] = useState(false);
  const [last, setLast] = useState('nothing yet');
  return (
    <div className="p-4">
      <Button onClick={() => setAsking(true)}>Open another file</Button>
      <p role="status">Last: {last}</p>
      {asking && (
        <DiscardDialog
          keep={() => setLast('keep editing')}
          discard={() => setLast('discard changes')}
          closed={() => setAsking(false)}
        />
      )}
    </div>
  );
}
export const UnsavedText: Story = {
  name: 'Unsaved text',
  render: () => <Discard />,
};
