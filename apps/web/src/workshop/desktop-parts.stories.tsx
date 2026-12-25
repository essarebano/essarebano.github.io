import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactNode } from 'react';
import '../desktop/desktop.css';
import Architecture from '../desktop/Architecture';
import { DesktopClock } from '../desktop/DesktopClock';
import { DiagramPreview } from '../desktop/Diagram';
import { documentIds, documents, type DocumentId } from '../desktop/documents';
import { FileExplorer, TextEditor } from '../desktop/FileApps';
import { Palette, PaletteButton, type Command } from '../desktop/Palette';
import { Settings } from '../desktop/Settings';
import type { Preferences, WallpaperView } from '../desktop/storage';
import { defaultOptions } from '../desktop/wallpaper/options';
import systemImage from '../../../../docs/portfolio-os/diagrams/system.svg?no-inline';
import { useStill } from './Stage';
import './workshop.css';

/** The space that a window gives to an app */
function App({ children }: { children: ReactNode }) {
  return <div className="shop-app">{children}</div>;
}

const meta = {
  title: 'Desktop/Apps and tools',
  tags: ['!autodocs'],
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Clock: Story = {
  render: () => (
    <div className="p-4">
      <DesktopClock />
    </div>
  ),
};

function Commands() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState('Nothing yet');
  const command = (group: string, label: string, note?: string): Command => ({
    group,
    label,
    note,
    run: () => setLast(label),
  });
  return (
    <div className="p-4">
      <PaletteButton open={() => setOpen(true)} />
      <p role="status">Last command: {last}</p>
      {open && (
        <Palette
          commands={[
            command('Open', 'Profile'),
            command('Open', 'Projects', 'Open'),
            command('Theme', 'Light', 'Current'),
            command('Theme', 'Dark'),
          ]}
          closed={() => setOpen(false)}
        />
      )}
    </div>
  );
}
export const CommandPalette: Story = {
  name: 'Command palette',
  render: () => <Commands />,
};

/** Settings that only last as long as the story */
function SampleSettings() {
  const [preferences, setPreferences] = useState<Preferences>({
    theme: 'auto',
    reduceMotion: false,
    layout: 'floating',
  });
  const [wallpaper, setWallpaper] = useState<WallpaperView>('3d');
  const [options, setOptions] = useState(defaultOptions);
  return (
    <Settings
      systemReduced={useStill()}
      preferences={preferences}
      change={(change) => setPreferences({ ...preferences, ...change })}
      wallpaper={wallpaper}
      changeWallpaper={setWallpaper}
      options={options}
      changeOptions={(change) => setOptions({ ...options, ...change })}
      reset={() => Promise.resolve('This sample keeps nothing to reset.')}
      resetting={false}
      unsaved={() => false}
    />
  );
}
export const SettingsApp: Story = {
  name: 'Settings app',
  render: () => (
    <App>
      <SampleSettings />
    </App>
  ),
};

export const Files: Story = {
  render: () => (
    <App>
      <FileExplorer open={() => {}} />
    </App>
  ),
};
export const Editor: Story = {
  render: () => (
    <App>
      <TextEditor
        active={false}
        resetting={false}
        changed={() => {}}
        savedForSession={() => {}}
        busy={() => {}}
      />
    </App>
  ),
};
export const Diagram: Story = {
  render: () => (
    <div className="architecture">
      <DiagramPreview
        title="System diagram"
        item={{
          image: systemImage,
          alt: 'How the parts of the site fit together',
          width: 796,
          height: 656,
        }}
      />
    </div>
  ),
};

function Documents() {
  const [selection, select] = useState<DocumentId>('overview');
  return (
    <>
      <p className="p-4">
        Showing: {documents[selection]}, one of {documentIds.length} documents
      </p>
      <Architecture selection={selection} request={0} select={select} />
    </>
  );
}
export const ArchitectureApp: Story = {
  name: 'Architecture app',
  render: () => (
    <App>
      <Documents />
    </App>
  ),
};
