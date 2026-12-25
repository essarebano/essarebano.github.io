import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Collection,
  Race,
  channels,
  shelfNames,
  OfficePiece,
  times,
} from './office';
import { steps } from './turntable';

/** Every piece on this page. The coverage test reads this list. */
const shown = ['tv', 'ps4', 'handheld', 'gamepad', 'pegboard'] as const;
const meta = {
  title: 'Office/Games and TV',
  tags: ['!autodocs'],
  component: OfficePiece,
  args: { piece: 'tv', time: 'day', on: true, channel: 'game', step: 'pixels' },
  argTypes: {
    piece: { control: 'select', options: shown },
    time: { control: 'inline-radio', options: times },
    step: { control: 'inline-radio', options: steps },
    channel: { control: 'select', options: channels },
  },
} satisfies Meta<typeof OfficePiece>;
export default meta;
type Story = StoryObj<typeof meta>;

export const TV: Story = {};
export const SteamDeck: Story = {
  name: 'Steam Deck',
  args: { piece: 'handheld' },
};
export const Pegboard: Story = { args: { piece: 'pegboard' } };
export const RacingGame: Story = {
  name: 'Racing game',
  parameters: { controls: { disable: true } },
  render: () => <Race />,
};
export const CabinetCollection: Story = {
  name: 'Cabinet collection',
  parameters: { controls: { disable: true } },
  render: () => (
    <>
      {shelfNames.map((shelf) => (
        <section key={shelf}>
          <h2 className="app-label">{shelf}</h2>
          <Collection shelf={shelf} />
        </section>
      ))}
    </>
  ),
};
