import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { colorsAt, type Rgb } from '../desktop/wallpaper/palette';
import { HammyPair, Swatches } from './hammy';
import { channelColor, schemes, type Time } from './pieces';
import { steps } from './turntable';
import { times } from './office';

/** One model, from plain shapes to the finished art */
function Making({ step, time }: { step: (typeof steps)[number]; time: Time }) {
  return <HammyPair mood="sniff" time={time} step={step} />;
}
const hex = (color: Rgb) =>
  '#' +
  color.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('');
const clock = (hour: number) =>
  `${String(Math.floor(hour)).padStart(2, '0')}:${hour % 1 ? '30' : '00'}`;
/** The colors that the city takes from the sky at any hour */
function DayColors() {
  const [hour, setHour] = useState(18);
  const [rain, setRain] = useState(0);
  return (
    <>
      <div className="shop-bar shop-sliders">
        <label>
          Hour {clock(hour)}
          <input
            type="range"
            min="0"
            max="24"
            step="0.5"
            value={hour}
            onChange={(event) => setHour(event.currentTarget.valueAsNumber)}
          />
        </label>
        <label>
          Rain {Math.round(rain * 100)}%
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={rain}
            onChange={(event) => setRain(event.currentTarget.valueAsNumber)}
          />
        </label>
      </div>
      <Swatches
        colors={Object.fromEntries(
          Object.entries(colorsAt(hour % 24, rain)).map(([name, color]) => [
            name,
            hex(color),
          ]),
        )}
      />
    </>
  );
}

const meta = {
  title: 'Foundations/Pixel art',
  tags: ['!autodocs'],
  component: Making,
  args: { step: 'pixels', time: 'day' },
  argTypes: {
    step: { control: 'inline-radio', options: steps },
    time: { control: 'inline-radio', options: times },
  },
} satisfies Meta<typeof Making>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Blocks: Story = { args: { step: 'blocks' } };
export const Color: Story = { args: { step: 'color' } };
export const Light: Story = { args: { step: 'light' } };
export const Pixels: Story = {};
export const Outline: Story = { args: { step: 'outline' } };
export const CityColors: Story = {
  name: 'City colors',
  parameters: { controls: { disable: true } },
  render: () => <DayColors />,
};
export const OfficeLight: Story = {
  name: 'Office light',
  parameters: { controls: { disable: true } },
  render: () => (
    <>
      {times.map((time) => {
        const [sky, ground, sun] = schemes[time];
        return (
          <section key={time}>
            <h2 className="app-label">{time}</h2>
            <Swatches colors={{ sky, ground, sun }} />
          </section>
        );
      })}
      <section>
        <h2 className="app-label">TV channels</h2>
        <Swatches colors={channelColor} />
      </section>
    </>
  ),
};
