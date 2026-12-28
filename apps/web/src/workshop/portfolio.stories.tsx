import type { Meta, StoryObj } from '@storybook/react-vite';
import { portfolio } from '../portfolio/data';
import { caseStudyRoute, projectRoute } from '../portfolio/demo';
import { DemoCommand } from '../portfolio/DemoCommand';
import { Article, articles, pageTitles } from '../portfolio/Article';
import {
  Bullets,
  CvLink,
  EmailLink,
  Heading,
  Jobs,
  Logo,
  Month,
  Period,
  Skills,
  Tools,
} from '../portfolio/Entries';
import { logos } from '../portfolio/logos';
import './workshop.css';

/** A page about a made-up person, in the styles of the real pages */
function Page({ route }: { route: string }) {
  return (
    <div className="portfolio-page">
      <link rel="stylesheet" href="/portfolio.css" precedence="default" />
      <main>
        <Article content={portfolio} route={route} />
      </main>
    </div>
  );
}
const [, lighthouse] = portfolio.Projects;
const [bear] = articles(portfolio);
const [job] =
  typeof portfolio.Experience === 'string' ? [] : portfolio.Experience;
const meta = {
  title: 'Portfolio/Pages and entries',
  tags: ['!autodocs'],
  component: Page,
  args: { route: '/about/' },
  argTypes: {
    route: { control: 'select', options: Object.keys(pageTitles(portfolio)) },
  },
} satisfies Meta<typeof Page>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Profile: Story = {};
export const Projects: Story = { args: { route: '/projects/' } };
export const Project: Story = { args: { route: projectRoute(lighthouse) } };
export const CaseStudy: Story = { args: { route: caseStudyRoute(bear) } };
export const ToolLogos: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="portfolio-page">
      <link rel="stylesheet" href="/portfolio.css" precedence="default" />
      <main>
        <article className="portfolio">
          <Heading level={2}>Tool logos</Heading>
          <Skills
            groups={[
              { title: 'With a logo', skills: Object.keys(logos) },
              { title: 'Without one', skills: ['Something else'] },
            ]}
            level={3}
          />
        </article>
      </main>
    </div>
  ),
};
export const Entries: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="portfolio-page">
      <link rel="stylesheet" href="/portfolio.css" precedence="default" />
      <main>
        <article className="portfolio">
          <Heading level={2}>Heading</Heading>
          <Bullets items={['A list of plain lines', 'With nothing hidden']} />
          <p>
            One month: <Month value="2024-05" />. A period:{' '}
            {job && <Period job={job} />}
          </p>
          {typeof portfolio.Experience !== 'string' && (
            <Jobs jobs={portfolio.Experience} level={3} />
          )}
          {typeof portfolio.Skills !== 'string' && (
            <Skills groups={portfolio.Skills} level={3} />
          )}
          <p>
            <Logo name="React" /> A logo beside a word. The same tools as tags:
          </p>
          <Tools names={['React', 'TypeScript']} tags />
          <p>
            <EmailLink
              email="sample.person@example.com"
              className="action action-main"
            />
          </p>
          <p>
            <CvLink
              cv={{ file: 'sample.pdf', updated: '2024-05', bytes: 84_000 }}
            />
          </p>
          <p>
            <code>
              <DemoCommand />
            </code>
          </p>
        </article>
      </main>
    </div>
  ),
};
