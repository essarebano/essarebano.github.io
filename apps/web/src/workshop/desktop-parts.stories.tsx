import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactNode } from 'react';
import '../desktop/desktop.css';
import Architecture from '../desktop/Architecture';
import { DesktopClock } from '../desktop/DesktopClock';
import { DiagramPreview } from '../desktop/Diagram';
import { documentIds, documents, type DocumentId } from '../desktop/documents';
import {
  FileExplorer,
  TextEditor,
  type FileRequest,
} from '../desktop/FileApps';
import { Palette, PaletteButton, type Command } from '../desktop/Palette';
import { Settings } from '../desktop/Settings';
import type { Preferences, WallpaperView } from '../desktop/storage';
import { defaultOptions } from '../desktop/wallpaper/options';
import systemImage from '../../../../docs/portfolio-os/diagrams/system.svg?no-inline';
import { guestFiles } from './sample/files';
import { useStill } from './Stage';
import './workshop.css';

/** The space that a window gives to an app */
function App({ children }: { children: ReactNode }) {
  return <div className="shop-app">{children}</div>;
}

const meta = {
  title: 'Desktop/Apps and tools',
  tags: ['!autodocs'],
  // Their tables are at the end of the page.
  component: FileExplorer,
  subcomponents: {
    TextEditor,
    Settings,
    Palette,
    PaletteButton,
    Architecture,
    DiagramPreview,
  },
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj;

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
function SampleSettings({
  unsaved,
  resetting: started,
}: {
  unsaved: boolean;
  resetting: boolean;
}) {
  const [resetting, setResetting] = useState(started);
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
      reset={async () => {
        setResetting(true);
        await new Promise((done) => setTimeout(done, 1000));
        setResetting(false);
        return 'This sample keeps nothing to reset.';
      }}
      resetting={resetting}
      unsaved={() => unsaved}
    />
  );
}
export const SettingsApp: Story = {
  name: 'Settings app',
  render: () => (
    <App>
      <SampleSettings unsaved={false} resetting={false} />
    </App>
  ),
};
export const SettingsWithUnsavedText: Story = {
  name: 'Settings with unsaved text',
  render: () => (
    <App>
      <SampleSettings unsaved resetting={false} />
    </App>
  ),
};
export const SettingsDuringAReset: Story = {
  name: 'Settings during a reset',
  render: () => (
    <App>
      <SampleSettings unsaved={false} resetting />
    </App>
  ),
};

const note = '/home/guest/A saved note.txt';
/** Puts one sample file in My files. */
const saveNote = async () => {
  await guestFiles.writeText(note, 'Feed Hammy.\nWater the plant.\n');
};

function SampleExplorer() {
  const [last, setLast] = useState('nothing yet');
  return (
    <>
      <App>
        <FileExplorer
          open={({ path, existing }) =>
            setLast((existing ? 'open ' : 'start ') + path)
          }
        />
      </App>
      <p role="status">Last: {last}</p>
    </>
  );
}
export const Files: Story = {
  loaders: [saveNote],
  render: () => <SampleExplorer />,
};

/** Text editor with a file that something else asked for */
function SampleEditor({
  request,
  resetting = false,
}: {
  request?: FileRequest;
  resetting?: boolean;
}) {
  const [dirty, setDirty] = useState(false);
  return (
    <>
      <App>
        <TextEditor
          request={request}
          active={false}
          resetting={resetting}
          changed={setDirty}
          savedForSession={() => {}}
          busy={() => {}}
        />
      </App>
      <p role="status">{dirty ? 'Unsaved changes' : 'Nothing to lose'}</p>
    </>
  );
}
export const Editor: Story = { render: () => <SampleEditor /> };
const savedFile: FileRequest = { path: note, existing: true };
export const SavedFile: Story = {
  name: 'Saved file',
  loaders: [saveNote],
  render: () => <SampleEditor request={savedFile} />,
};
const siteFile: FileRequest = {
  path: '/portfolio/README.txt',
  existing: true,
};
export const ReadOnlyFile: Story = {
  name: 'Read-only file',
  render: () => <SampleEditor request={siteFile} />,
};
const lostFile: FileRequest = { path: '/home/guest/gone.txt', existing: true };
export const MissingFile: Story = {
  name: 'Missing file',
  render: () => <SampleEditor request={lostFile} />,
};
export const EditorDuringAReset: Story = {
  name: 'Editor during a reset',
  render: () => <SampleEditor resetting />,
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
