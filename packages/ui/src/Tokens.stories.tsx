import type { Meta, StoryObj } from '@storybook/react-vite';

const palette = [
  ['paper', 'Window and control surfaces', 'bg-paper text-ink'],
  ['ink', 'Text, borders and icons', 'bg-ink text-paper'],
  ['hover', 'Pointer feedback', 'bg-hover text-ink'],
  ['selected', 'Current app or selection', 'bg-selected text-ink'],
  ['focus', 'Keyboard focus', 'bg-focus text-paper'],
  ['danger', 'Destructive actions', 'bg-danger text-paper'],
  ['brand', 'The main action on a screen', 'bg-(--brand) text-(--brand-ink)'],
  ['plum', 'Controls around the office', 'bg-(--plum) text-(--cream)'],
] as const;

/** Switch the toolbar theme to compare pairs. Use the named utilities so contrast follows the surface. */
function Palette() {
  return (
    <ul className="m-0 list-none p-0 font-sans">
      {palette.map(([name, description, colors]) => (
        <li
          key={name}
          className={`flex flex-wrap items-center gap-4 p-4 ${colors}`}
        >
          <code className="w-32">--{name}</code>
          {description}
        </li>
      ))}
    </ul>
  );
}
const meta = {
  title: 'Foundations/Colors',
  parameters: {
    docs: {
      description: {
        component:
          'The shared colors, each paired with a text color that stays readable on it. Choose a color by its job, not by its looks. Drawings such as the office, Hammy and Makati have palettes of their own. Switch the theme in the toolbar to compare.',
      },
    },
  },
  component: Palette,
} satisfies Meta<typeof Palette>;
export default meta;
export const SemanticPairs: StoryObj<typeof meta> = { name: 'Semantic pairs' };
