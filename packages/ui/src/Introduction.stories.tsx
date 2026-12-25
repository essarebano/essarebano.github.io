import type { Meta, StoryObj } from '@storybook/react-vite';

const sections = [
  [
    'Hammy',
    'hammy-the-hamster',
    'A round, grumpy hamster and the tech manager of the office. Meet all of his moods, and see how one model serves both 2D and 3D.',
  ],
  [
    'Makati',
    'makati-day-weather-and-events',
    'The city on the desktop wallpaper, with its places, people, vehicles and food stalls. A whole day passes in five minutes.',
  ],
  [
    'Terminal',
    'terminal-drawings',
    'A globe, a hand game and other drawings made only of letters, in five color themes.',
  ],
  [
    'Portfolio',
    'portfolio-pages-and-entries',
    'The plain pages for a profile, projects and a CV, shown with a made-up person.',
  ],
  [
    'Desktop',
    'desktop-window',
    'The windows, apps and menus that visitors use once the computer is on.',
  ],
  [
    'Foundations',
    'foundations-pixel-art',
    'How plain shapes become pixel art, and the colors, type, spacing and frames that every part shares.',
  ],
  [
    'Controls',
    'controls-button',
    'Buttons and form rows, in each state the site uses.',
  ],
] as const;

/** The manager holds the address, so a link has to leave the preview frame. */
function DocsLink({ page, children }: { page: string; children: string }) {
  return (
    <a href={`./?path=/docs/${page}--docs`} target="_top">
      {children}
    </a>
  );
}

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
        Portfolio OS is Essa’s portfolio, built as a small computer that you can
        explore. This catalog takes it apart. Every object, character and
        control has a page that says what it is, why it looks that way and how
        it works.
      </p>
      <h2 className="mt-6 mb-2" style={{ font: 'var(--lettering-m)' }}>
        Start in the office
      </h2>
      <p>
        The site opens in a pixel-art room with a desk, a couch, a corner for
        games and a hamster in charge. It is the home office Essa imagines, and
        some of its pieces are inspired by things Essa has owned. Turn the room
        around, then look at each object up close.
      </p>
      <p>
        <DocsLink page="office-the-room">Visit the office</DocsLink>
      </p>
      <h2 className="mt-6 mb-2" style={{ font: 'var(--lettering-m)' }}>
        Then look around
      </h2>
      <ul className="m-0 list-none p-0">
        {sections.map(([name, page, about]) => (
          <li key={name} className="py-2 border-0 border-t border-solid">
            <strong className="app-label">
              <DocsLink page={page}>{name}</DocsLink>
            </strong>
            <br />
            {about}
          </li>
        ))}
      </ul>
      <h2 className="mt-6 mb-2" style={{ font: 'var(--lettering-m)' }}>
        How to read a page
      </h2>
      <p>
        Each page starts with a short introduction for everyone. Below it you
        can change the piece with its controls. The last part, “Use it”, is for
        developers and names the files behind it. The theme button in the
        toolbar switches between light and dark.
      </p>
    </main>
  );
}

const meta = {
  title: 'Introduction',
  component: Introduction,
  // It has nothing to change, so it gets the whole window.
  parameters: { controls: { disable: true }, options: { showPanel: false } },
  tags: ['!autodocs'],
} satisfies Meta<typeof Introduction>;
export default meta;
export const Welcome: StoryObj<typeof meta> = {};
