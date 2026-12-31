import type { Meta, StoryObj } from '@storybook/react-vite';
import { Fur, HammyPair, MoodBoard, SpriteSheet, StrideStudy } from './hammy';
import { times } from './office';
import { moods } from './pieces';
import { steps } from './turntable';

const meta = {
  title: 'Hammy/The hamster',
  tags: ['!autodocs'],
  component: HammyPair,
  args: { mood: 'walk', time: 'day', step: 'pixels' },
  argTypes: {
    mood: { control: 'select', options: moods },
    time: { control: 'inline-radio', options: times },
    step: { control: 'inline-radio', options: steps },
  },
} satisfies Meta<typeof HammyPair>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InBothRooms: Story = { name: 'In both rooms' };
export const StrideByStride: Story = {
  parameters: { controls: { include: ['time', 'step'] } },
  render: ({ time, step }) => <StrideStudy time={time} step={step} />,
};
export const Sprinting: Story = { args: { mood: 'sprint' } };
export const PackingCheeks: Story = { args: { mood: 'pouch' } };
export const Washing: Story = { args: { mood: 'scrub' } };
export const Petting: Story = { args: { mood: 'happy' } };
export const GivingOrders: Story = { args: { mood: 'boss' } };
export const Sunbathing: Story = {
  args: { mood: 'sunbathe', time: 'morning' },
};
export const Turning: Story = { args: { mood: 'pivot' } };
export const Nesting: Story = { args: { mood: 'nest' } };
export const Resting: Story = { args: { mood: 'pancake' } };
export const AskingForSeeds: Story = { args: { mood: 'beg' } };
export const Foraging: Story = { args: { mood: 'forage' } };
export const CarryingSeeds: Story = { args: { mood: 'carrySeeds' } };
export const HidingSeeds: Story = { args: { mood: 'stash' } };
export const Standing: Story = { args: { mood: 'sniff' } };
export const Running: Story = { args: { mood: 'run' } };
export const Asleep: Story = { args: { mood: 'asleep', time: 'night' } };
export const PlainBlocks: Story = {
  name: 'Plain blocks',
  args: { step: 'blocks' },
};
export const EveryMood: Story = {
  name: 'Every mood',
  parameters: { controls: { disable: true } },
  render: () => <MoodBoard />,
};
export const Sheet: Story = {
  parameters: { controls: { disable: true } },
  render: () => <SpriteSheet />,
};
export const FurColors: Story = {
  name: 'Fur colors',
  parameters: { controls: { disable: true } },
  render: () => <Fur />,
};
