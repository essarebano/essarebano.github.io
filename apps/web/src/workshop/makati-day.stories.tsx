import type { Meta, StoryObj } from '@storybook/react-vite';
import '../desktop/desktop.css';
import { Wallpaper } from '../desktop/Wallpaper';
import type { WallpaperView } from '../desktop/storage';
import {
  choices,
  defaultOptions,
  type WallpaperOptions,
} from '../desktop/wallpaper/options';
import type { Period } from '../daytime';
import { times } from './office';
import { useSeen, useStill } from './Stage';

interface Args extends WallpaperOptions {
  view: WallpaperView;
  theme: 'light' | 'dark';
  /** The hour in the office, for a visitor who comes from there */
  arrived?: Period;
  /** A full-size window hides the picture, so it holds still */
  covered: boolean;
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
  theme,
  arrived,
  covered,
}: Args) {
  const still = useStill();
  const { place, seen } = useSeen<HTMLDivElement>();
  const key = [
    time,
    minutes,
    weather,
    event,
    streets,
    christmas,
    theme,
    arrived,
  ].join();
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
          theme={theme}
          arrived={arrived}
          options={{ time, minutes, weather, event, streets, christmas }}
          reduced={still}
          covered={covered}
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
    theme: 'light',
    covered: false,
  },
  argTypes: {
    view: { control: 'inline-radio', options: ['3d', '2d', 'gradient'] },
    time: pick(choices.time),
    minutes: pick(choices.minutes),
    weather: pick(choices.weather),
    event: pick(choices.event),
    streets: pick(choices.streets),
    christmas: pick(choices.christmas),
    theme: { control: 'inline-radio', options: ['light', 'dark'] },
    arrived: { control: 'inline-radio', options: times },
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
export const FromTheOffice: Story = {
  name: 'From the office',
  args: { view: '2d', time: 'cycle', arrived: 'sunset' },
};
export const DarkTheme: Story = {
  name: 'Dark theme',
  args: { view: '2d', time: 'cycle', theme: 'dark' },
};
export const BehindAWindow: Story = {
  name: 'Behind a window',
  args: { view: '2d', time: 'cycle', covered: true },
};
