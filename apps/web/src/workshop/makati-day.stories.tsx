import type { Meta, StoryObj } from '@storybook/react-vite';
import '../desktop/desktop.css';
import { Wallpaper } from '../desktop/Wallpaper';
import type { WallpaperView } from '../desktop/storage';
import {
  choices,
  defaultOptions,
  type WallpaperOptions,
} from '../desktop/wallpaper/options';
import { useSeen, useStill } from './Stage';

interface Args extends WallpaperOptions {
  view: WallpaperView;
}
/** The wallpaper as the desktop shows it */
function Scene({
  view,
  time,
  minutes,
  weather,
  event,
  streets,
  christmas,
}: Args) {
  const still = useStill();
  const { place, seen } = useSeen<HTMLDivElement>();
  const key = [time, minutes, weather, event, streets, christmas].join();
  return (
    <div
      ref={place}
      className="shop-scene"
      role="img"
      aria-label={`Makati: ${time}, weather ${weather}, event ${event}`}
    >
      {seen && (
        <Wallpaper
          key={key}
          view={view}
          theme="light"
          options={{ time, minutes, weather, event, streets, christmas }}
          reduced={still}
          covered={false}
        />
      )}
    </div>
  );
}
const pick = (options: readonly string[]) => ({
  control: 'select' as const,
  options,
});
const meta = {
  title: 'Makati/Day, weather and events',
  tags: ['!autodocs'],
  component: Scene,
  args: {
    view: '3d',
    ...defaultOptions,
    time: 'afternoon',
    weather: 'clear',
    event: 'none',
  },
  argTypes: {
    view: { control: 'inline-radio', options: ['3d', '2d', 'gradient'] },
    time: pick(choices.time),
    minutes: pick(choices.minutes),
    weather: pick(choices.weather),
    event: pick(choices.event),
    streets: pick(choices.streets),
    christmas: pick(choices.christmas),
  },
} satisfies Meta<typeof Scene>;
export default meta;
type Story = StoryObj<typeof meta>;

export const In3D: Story = { name: 'In 3D' };
export const In2D: Story = { name: 'In 2D', args: { view: '2d' } };
export const PastelGradient: Story = {
  name: 'Pastel gradient',
  args: { view: 'gradient' },
};
export const FloodedStreets: Story = {
  name: 'Flooded streets',
  args: { view: '2d', weather: 'flood' },
};
export const Fiesta: Story = { args: { view: '2d', event: 'fiesta' } };
export const Concert: Story = {
  args: { view: '2d', event: 'concert', time: 'evening' },
};
export const Marathon: Story = {
  args: { view: '2d', event: 'marathon', time: 'evening' },
};
export const Christmas: Story = {
  args: { view: '2d', christmas: 'on', time: 'evening' },
};
