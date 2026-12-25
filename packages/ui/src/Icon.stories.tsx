import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon, iconNames } from './Icon';
const meta = {
  component: Icon,
  title: 'Desktop/Icon',
  parameters: {
    docs: {
      description: {
        component:
          'A pictogram on the same 16-pixel grid as the logo. Show it at 32 or 64px, so that each pixel stays whole. It is decorative and has no name of its own, so always put it beside a label or inside a control that has one.',
      },
    },
  },
  args: { name: 'terminal' },
  render: (args) => (
    <div className="size-16">
      <Icon {...args} />
    </div>
  ),
  argTypes: {
    name: {
      control: 'select',
      options: iconNames,
    },
  },
} satisfies Meta<typeof Icon>;
export default meta;
export const Pictogram: StoryObj<typeof meta> = {};

export const SizeComparison: StoryObj<typeof meta> = {
  name: 'Size comparison',
  render: () => (
    <div className="flex flex-wrap gap-3">
      {['light', 'dark'].map((theme) => (
        <div key={theme} data-theme={theme} className="bg-paper text-ink">
          {iconNames.map((name) => (
            <div key={name} className="flex items-center gap-2 p-1 text-sm">
              <span className="w-24">{name}</span>
              <span className="size-8 bg-selected">
                <Icon name={name} />
              </span>
              <span className="size-16">
                <Icon name={name} />
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
};
