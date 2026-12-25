import type { Meta, StoryObj } from '@storybook/react-vite';
import { createWindowRuntime } from '@portfolio/runtime';
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { apps } from '../desktop/apps';
import '../desktop/desktop.css';
import { WindowFrame, type Operation } from '../desktop/WindowFrame';
import { useStill } from './Stage';
import './workshop.css';

/** One window on a small desktop of its own */
function MovingWindow({
  title,
  compact,
  text,
}: {
  title: string;
  /** Fills the space, as on a phone */
  compact: boolean;
  text: string;
}) {
  const reduced = useStill();
  const stage = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ width: 600, height: 480 });
  const [panel, setPanel] = useState<Operation>();
  const [runtime] = useState(() => {
    const made = createWindowRuntime([
      {
        ...apps[0],
        initial: { x: 40, y: 32, width: 360, height: 260 },
        minimum: { width: 260, height: 180 },
      },
    ]);
    made.launch(apps[0].id);
    return made;
  });
  const [win] = useSyncExternalStore(runtime.subscribe, runtime.getState);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([{ contentRect }]) =>
      setArea({ width: contentRect.width, height: contentRect.height }),
    );
    watch.observe(stage.current!);
    return () => watch.disconnect();
  }, []);
  const manifest = { ...apps[0], title, minimum: { width: 260, height: 180 } };
  return (
    <div className="desk shop-frame" data-motion={reduced ? 'reduced' : 'full'}>
      <div className="desk-area shop-area" ref={stage}>
        {!win || win.minimized ? (
          <button
            className="action"
            onClick={() =>
              win ? runtime.focus(win.id) : runtime.launch(apps[0].id)
            }
          >
            Open {title}
          </button>
        ) : (
          <WindowFrame
            win={win}
            manifest={manifest}
            area={area}
            layer={1}
            compact={compact}
            keyboard={false}
            hasHome={false}
            active
            obscured={false}
            reduced={reduced}
            panel={panel}
            setPanel={setPanel}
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
            <div className="p-4">{text}</div>
          </WindowFrame>
        )}
      </div>
    </div>
  );
}
const meta = {
  title: 'Desktop/Window',
  tags: ['!autodocs'],
  component: MovingWindow,
  args: {
    title: 'Sample window',
    compact: false,
    text: 'Drag the title, pull an edge, or use the arrow keys on a handle.',
  },
} satisfies Meta<typeof MovingWindow>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Floating: Story = {};
export const OnAPhone: Story = { name: 'On a phone', args: { compact: true } };
