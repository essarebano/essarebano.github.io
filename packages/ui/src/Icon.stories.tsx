import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon, iconNames } from './Icon';
const meta = {
  component: Icon,
  title: 'Desktop/Icon',
  args: { name: 'desktop' },
  render: (args) => (
    <div className="size-14">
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
  render: () => (
    <div className="flex flex-wrap gap-3">
      {['light', 'dark'].map((theme) => (
        <div key={theme} data-theme={theme} className="bg-paper text-ink">
          {iconNames.map((name) => (
            <div key={name} className="flex items-center gap-2 p-1 text-sm">
              <span className="w-24">{name}</span>
              <span className="size-6 bg-selected">
                <Icon name={name} />
              </span>
              <span className="size-7">
                <Icon name={name} />
              </span>
              <span className="size-14">
                <Icon name={name} />
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
};
