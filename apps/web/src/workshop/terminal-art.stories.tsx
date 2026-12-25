import type { Meta, StoryObj } from '@storybook/react-vite';
import { artNames, gallery, say } from '../terminal/art';
import type { Mood } from '../terminal/dialogue';
import { Hamster } from '../terminal/Hamster';
import { Hands } from '../terminal/Hands';
import type { Hand } from '../terminal/hands-art';
import { Scene } from '../terminal/Scene';
import { themeNames, type Theme } from '../terminal/themes';
import { useStill } from './Stage';
import { TerminalPane } from './terminal';

const moodNames: Record<Mood, true> = {
  grumpy: true,
  energetic: true,
  sleepy: true,
  cozy: true,
  curious: true,
  delighted: true,
};
const moods = Object.keys(moodNames) as Mood[];

function Globe({
  theme,
  hour,
  goodnight,
  typed,
}: {
  theme: Theme;
  hour: number;
  goodnight: boolean;
  /** Letters in the prompt */
  typed: number;
}) {
  return (
    <TerminalPane theme={theme}>
      <Scene
        play={!useStill()}
        hour={hour}
        goodnight={goodnight}
        typed={typed}
        controls
      />
    </TerminalPane>
  );
}
const meta = {
  title: 'Terminal/Drawings',
  tags: ['!autodocs'],
  component: Globe,
  args: { theme: 'dracula', hour: 10, goodnight: false, typed: 0 },
  argTypes: {
    theme: { control: 'inline-radio', options: themeNames },
    hour: { control: { type: 'range', min: 0, max: 24, step: 0.5 } },
    typed: { control: { type: 'range', min: 0, max: 40, step: 1 } },
  },
} satisfies Meta<typeof Globe>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Leaves controls of the globe out of a story that has no use for them. */
const without = (...names: string[]): object =>
  Object.fromEntries(names.map((name) => [name, { table: { disable: true } }]));
const themeOnly = without('hour', 'goodnight', 'typed');

export const TurningGlobe: Story = { name: 'Turning globe' };
export const GoodNight: Story = {
  name: 'Good night',
  args: { hour: 22, goodnight: true },
};

interface FaceArgs {
  theme: Theme;
  mood: Mood;
  typed: number;
}
function Face({ theme, mood, typed }: FaceArgs) {
  return (
    <TerminalPane theme={theme}>
      <Hamster mood={mood} play={!useStill()} typed={typed} controls />
    </TerminalPane>
  );
}
export const HammyInText: StoryObj<typeof Face> = {
  name: 'Hammy in text',
  args: { mood: 'curious' },
  argTypes: {
    mood: { control: 'select', options: moods },
    ...without('hour', 'goodnight'),
  },
  render: (args) => <Face {...args} />,
};

const throws: Hand[] = ['rock', 'paper', 'scissors'];
interface GameArgs {
  theme: Theme;
  yours: Hand;
  mine: Hand;
}
/** Whether the first hand beats the second. Null is a tie. */
const wins = (yours: Hand, mine: Hand) =>
  yours === mine
    ? null
    : (throws.indexOf(yours) - throws.indexOf(mine) + 3) % 3 === 1;
function Game({ theme, yours, mine }: GameArgs) {
  const won = wins(yours, mine);
  return (
    <TerminalPane theme={theme}>
      <Hands
        key={yours + mine}
        duel={{ yours, mine, won }}
        play={!useStill()}
        text={won === null ? 'A tie.' : won ? 'You win.' : 'You lose.'}
      />
    </TerminalPane>
  );
}
export const HandGame: StoryObj<typeof Game> = {
  name: 'Hand game',
  args: { yours: 'paper', mine: 'rock' },
  argTypes: {
    yours: { control: 'inline-radio', options: throws },
    mine: { control: 'inline-radio', options: throws },
    ...themeOnly,
  },
  render: (args) => <Game {...args} />,
};

export const TextGallery: Story = {
  name: 'Text gallery',
  argTypes: { ...themeOnly },
  render: ({ theme }) => (
    <TerminalPane theme={theme}>
      <ul className="shop-grid shop-ascii">
        {artNames.map((name) => (
          <li key={name}>
            <pre className="ascii drawing" aria-hidden="true">
              {gallery[name].join('\n')}
            </pre>
            <span>{name}</span>
          </li>
        ))}
      </ul>
    </TerminalPane>
  ),
};
export const SnailSays: StoryObj<{ theme: Theme; text: string }> = {
  name: 'Snail says',
  args: { text: 'Slow is smooth.' },
  argTypes: { ...themeOnly },
  render: ({ theme, text }) => (
    <TerminalPane theme={theme}>
      <pre className="ascii drawing">{say(text)}</pre>
    </TerminalPane>
  ),
};
