import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  createWindowRuntime,
  tileWindows,
  type AppManifest,
} from '@portfolio/runtime';
import { Button } from '@portfolio/ui';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import '../desktop/desktop.css';
import { WindowFrame, type Operation } from '../desktop/WindowFrame';
import { useStill } from './Stage';
import './workshop.css';

/** Fails on its first try, like an app whose code did not arrive */
function Broken({ fails, text }: { fails: RefObject<boolean>; text: string }) {
  if (fails.current) throw new Error('A sample crash');
  return text;
}

interface Args {
  /** The name in the title bar */
  title: string;
  /** What the window holds */
  text: string;
  /** Fills the space, as on a phone */
  compact: boolean;
  /** A second window beside the first */
  pair: boolean;
  /** Fits the windows side by side */
  tiled: boolean;
  /** The app inside fails until someone tries again */
  crashed: boolean;
}
const minimum = { width: 200, height: 180 };

/** Windows on a small desktop of their own, wired as main.tsx wires them */
function SampleDesktop({ title, text, compact, pair, tiled, crashed }: Args) {
  const reduced = useStill();
  // Every story has windows of its own, also on one page.
  const id = useId();
  const stage = useRef<HTMLDivElement>(null);
  const fails = useRef(crashed);
  const [area, setArea] = useState({ width: 600, height: 480 });
  const [adjusting, setAdjusting] = useState<{
    id: string;
    operation: Operation;
  }>();
  const [source, setSource] = useState<DOMRect>();
  const names = pair ? [title, 'Another window'] : [title];
  const manifests: AppManifest[] = names.map((name, i) => ({
    id: id + i,
    title: name,
    initial: { x: 24 + i * 96, y: 24 + i * 120, width: 360, height: 260 },
    minimum,
  }));
  const [runtime] = useState(() => {
    const made = createWindowRuntime(manifests);
    for (const app of manifests) made.launch(app.id);
    return made;
  });
  const windows = useSyncExternalStore(runtime.subscribe, runtime.getState);
  const active = windows.filter((win) => !win.minimized).at(-1);
  const tiles =
    tiled && !compact
      ? tileWindows(
          manifests.filter((app) =>
            windows.some((win) => win.id === app.id && !win.minimized),
          ),
          area,
        )
      : undefined;
  // Tiles that do not fit take turns.
  const single = compact || (tiled && !tiles);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([{ contentRect }]) =>
      setArea({ width: contentRect.width, height: contentRect.height }),
    );
    watch.observe(stage.current!);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    fails.current = false;
  }, []);
  return (
    <div
      className="desk shop-frame"
      data-motion={reduced ? 'reduced' : undefined}
      data-compact={compact || undefined}
    >
      {compact && (
        <header className="desk-menu">
          <Button
            disabled={!active}
            onClick={() => active && runtime.minimize(active.id)}
          >
            Home
          </Button>
        </header>
      )}
      <div className="desk-area shop-area" ref={stage}>
        {manifests.map((app) => (
          <Button
            key={app.id}
            disabled={windows.some(
              (win) => win.id === app.id && !win.minimized && !single,
            )}
            onClick={(event) => {
              setSource(event.currentTarget.getBoundingClientRect());
              runtime.launch(app.id);
            }}
          >
            Open {app.title}
          </Button>
        ))}
        {manifests.map((app) => {
          const layer = windows.findIndex((win) => win.id === app.id);
          if (layer < 0) return null;
          const win = windows[layer];
          return (
            <WindowFrame
              key={win.id}
              win={win}
              manifest={app}
              recovery={{ label: 'Profile web page', href: '/about/' }}
              area={area}
              layer={layer + 1}
              compact={single}
              keyboard={false}
              hasHome={compact}
              active={active?.id === win.id}
              tile={tiles?.get(win.id)}
              obscured={single && active?.id !== win.id && !win.minimized}
              reduced={reduced}
              panel={adjusting?.id === win.id ? adjusting.operation : undefined}
              setPanel={(operation) =>
                setAdjusting(operation && { id: win.id, operation })
              }
              source={source}
              place={(bounds, exact) =>
                runtime.place(win.id, bounds, exact ? undefined : area)
              }
              save={() => {}}
              focus={() => runtime.focus(win.id)}
              maximize={() => runtime.maximize(win.id)}
              snap={(target) => runtime.snap(win.id, target)}
              stop={(close) =>
                close ? runtime.close(win.id) : runtime.minimize(win.id)
              }
            >
              <div className="p-4">
                <Broken fails={fails} text={text} />
              </div>
            </WindowFrame>
          );
        })}
      </div>
    </div>
  );
}
const choices = ['title', 'text', 'compact', 'pair', 'tiled', 'crashed'];
const meta = {
  title: 'Desktop/Window',
  tags: ['!autodocs'],
  // The page has the table of the real frame. The stories choose from the
  // short list of the sample desktop around it.
  component: WindowFrame,
  render: (args) => <SampleDesktop {...args} />,
  parameters: { controls: { include: choices } },
  args: {
    title: 'Sample window',
    text: 'Drag the title, pull an edge, or use the arrow keys on a handle.',
    compact: false,
    pair: false,
    tiled: false,
    crashed: false,
  },
  // A window starts with these. Change the story to see them.
  argTypes: {
    pair: { control: false },
    crashed: { control: false },
  },
} satisfies Omit<Meta<Args>, 'component'> & { component: unknown };
export default meta;
type Story = StoryObj<Args>;

export const Floating: Story = {};
export const FrontAndBack: Story = {
  name: 'Front and back',
  args: { pair: true, text: 'Press a window to bring it to the front.' },
};
export const Tiled: Story = {
  args: {
    pair: true,
    tiled: true,
    text: 'The layout holds each window in place.',
  },
};
export const OnAPhone: Story = {
  name: 'On a phone',
  args: { compact: true, text: 'Home goes back to the apps.' },
};
export const Crashed: Story = {
  args: { crashed: true, text: 'It works again.' },
  parameters: {
    // The window catches the sample crash, so the console can stay quiet.
    react: { rootOptions: { onCaughtError() {} } },
  },
};
