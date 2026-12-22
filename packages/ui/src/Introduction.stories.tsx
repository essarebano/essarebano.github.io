import type { Meta, StoryObj } from '@storybook/react-vite';

const parts = [
  ['Colors', 'Paper, ink, the brand yellow and what each color is for'],
  ['Type', 'Pixel lettering for titles and labels, plain text to read'],
  ['Spacing', 'One scale for gaps and padding'],
  ['Frames', 'Borders, shadows and the two kinds of button'],
  ['Motion', 'How long feedback lasts, and what reduced motion skips'],
  ['Logo and icons', 'One logo, and pictograms on the same grid'],
] as const;

/** The first page of the catalog. */
function Introduction() {
  return (
    <main className="max-w-2xl">
      <img src="/favicon.svg" alt="" width="64" height="64" />
      <h1
        className="mt-4 mb-2 font-normal"
        style={{ font: 'var(--lettering-l)' }}
      >
        Portfolio OS
      </h1>
      <p>
        These are the shared parts of the office, login, desktop, pages and
        Terminal. Each surface keeps its own character and draws on one set of
        colors, letters, frames and controls.
      </p>
      <h2 className="mt-6 mb-2" style={{ font: 'var(--lettering-m)' }}>
        Foundations
      </h2>
      <ul className="m-0 list-none p-0">
        {parts.map(([name, about]) => (
          <li key={name} className="py-2 border-0 border-t border-solid">
            <strong className="app-label">{name}</strong>
            <br />
            {about}
          </li>
        ))}
      </ul>
      <h2 className="mt-6 mb-2" style={{ font: 'var(--lettering-m)' }}>
        Controls
      </h2>
      <p>
        The other sections show each control in the states the desktop uses.
        Switch the theme in the toolbar to see them on slate paper.
      </p>
    </main>
  );
}

const meta = {
  title: 'Introduction',
  component: Introduction,
  tags: ['!autodocs'],
} satisfies Meta<typeof Introduction>;
export default meta;
export const Welcome: StoryObj<typeof meta> = {};
