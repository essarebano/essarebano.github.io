import type { Meta, StoryObj } from '@storybook/react-vite';
import { Menu } from './Menu';
const meta = {
  title: 'Desktop/Menu',
  parameters: {
    docs: {
      description: {
        component:
          'A button that opens a short list of links or actions. Tab moves through the list and Escape closes it. Add MenuOptions for one choice from a few. For a setting in a form, use FieldRow with a select.',
      },
    },
  },
  component: Menu,
  args: {
    label: 'Window',
    children: (
      <>
        <button aria-current="true">Terminal</button>
        <button>Restore Architecture</button>
        <button disabled>Tile windows</button>
      </>
    ),
  },
  argTypes: {
    children: { control: false },
    icon: { control: false },
  },
} satisfies Meta<typeof Menu>;
export default meta;
export const WindowActions: StoryObj<typeof meta> = { name: 'Window actions' };

/** The site opens its About menu from the logo. The label still names the button. */
export const WithAPicture: StoryObj<typeof meta> = {
  name: 'With a picture',
  args: {
    label: 'About this sample',
    icon: <img src="/favicon.svg" alt="" width="32" height="32" />,
    children: (
      <>
        <p>
          <strong>A sample menu</strong>
        </p>
        <button>Close all windows</button>
        <a href="#top" target="_self">
          Back to the top
        </a>
      </>
    ),
  },
};
/** On a phone the button shows the name of the open app, and its label says what it opens. */
export const WithOtherWords: StoryObj<typeof meta> = {
  name: 'With other words',
  args: {
    label: 'Terminal menu',
    icon: 'Terminal',
    children: <button>Close Terminal</button>,
  },
};
