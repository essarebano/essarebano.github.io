import type { ReactNode } from 'react';
import type { Block, Content, Project } from '../../build/content';
import { demoSlug, projectDemoUrl, projectRoute } from './demo.ts';
import { DemoCommand } from './DemoCommand.tsx';
import {
  Bullets,
  CvLink,
  EmailLink,
  Heading,
  Jobs,
  Month,
  Period,
  Skills,
} from './Entries.tsx';

/** Every static page and its title, in the order of the sitemap. */
export const pageTitles = (content: Content): Record<string, string> => ({
  '/about/': 'Profile',
  '/experience/': 'Experience',
  '/projects/': 'Projects',
  ...Object.fromEntries(
    content.Projects.map((project) => [projectRoute(project), project.title]),
  ),
  '/resume/': 'CV',
});

function NewTab({
  href,
  className = 'standalone',
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children} (new tab)
    </a>
  );
}

/** The picture of a project. Its text says the rest. */
function Picture({ project: { image } }: { project: Project }) {
  return (
    image && (
      <img
        className="picture"
        src={'/' + image.file}
        alt={image.alt}
        width="960"
        height="540"
        loading="lazy"
        decoding="async"
      />
    )
  );
}

function Notes({ blocks, level }: { blocks: Block[]; level: number }) {
  return blocks.map((block, i) =>
    block.kind === 'list' ? (
      <Bullets key={i} items={block.items} />
    ) : block.kind === 'heading' ? (
      <Heading key={i} level={level} className="entry-title">
        {block.text}
      </Heading>
    ) : (
      <p key={i}>{block.text}</p>
    ),
  );
}

export type ArchitectureView = 'overview' | 'decisions';
type OpenArchitecture = (view: ArchitectureView) => void;
const architectureGuide =
  'https://github.com/essarebano/essarebano.github.io/blob/main/docs/portfolio-os/ARCHITECTURE.md';
const decisions =
  'https://github.com/essarebano/essarebano.github.io/tree/main/docs/decisions';

/** Turns “Open Architecture” in the summary of this site into a real link. */
function Summary({
  project: { slug, summary },
  onArchitecture,
}: {
  project: Project;
  onArchitecture?: OpenArchitecture;
}) {
  const words = 'Open Architecture';
  const at = slug === demoSlug ? summary.indexOf(words) : -1;
  if (at < 0) return <p>{summary}</p>;
  return (
    <p>
      {summary.slice(0, at)}
      {onArchitecture ? (
        <button
          type="button"
          className="text-link"
          onClick={() => onArchitecture('overview')}
        >
          {words}
        </button>
      ) : (
        <a href={architectureGuide}>{words}</a>
      )}
      {summary.slice(at + words.length)}
    </p>
  );
}

function UnderTheHood({
  source,
  level,
  onArchitecture,
}: {
  source?: string;
  level: number;
  onArchitecture?: OpenArchitecture;
}) {
  return (
    <section>
      <Heading level={level} className="section-title">
        Look under the hood
      </Heading>
      {/* Safari drops the list role when the bullets are hidden. */}
      <ul className="evidence" role="list">
        {source && (
          <li>
            <NewTab href={source} className="action">
              Source
            </NewTab>
          </li>
        )}
        {(
          [
            ['Architecture', 'overview', architectureGuide],
            ['Decisions', 'decisions', decisions],
          ] as const
        ).map(([label, view, href]) => (
          <li key={view}>
            {onArchitecture ? (
              <button
                type="button"
                className="action"
                onClick={() => onArchitecture(view)}
              >
                {label}
              </button>
            ) : (
              <NewTab href={href} className="action">
                {label}
              </NewTab>
            )}
          </li>
        ))}
        <li>
          <NewTab href="/storybook/" className="action">
            Storybook
          </NewTab>
        </li>
      </ul>
    </section>
  );
}

function ProjectDetails({
  project,
  level,
  onDemo,
  onArchitecture,
}: {
  project: Project;
  level: number;
  onDemo?: () => void;
  onArchitecture?: OpenArchitecture;
}) {
  const thisSite = project.slug === demoSlug;
  return (
    <>
      <Summary project={project} onArchitecture={onArchitecture} />
      <Picture project={project} />
      {thisSite && (
        <UnderTheHood
          source={project.source}
          level={level}
          onArchitecture={onArchitecture}
        />
      )}
      <Heading level={level} className="section-title">
        Project notes
      </Heading>
      <Notes blocks={project.notes} level={level + 1} />
      {thisSite && (
        <section className="demo">
          <Heading level={level} className="section-title">
            Try it
          </Heading>
          <p>
            Read the bundled file in Terminal. Press Run on the example
            {onDemo ? ' or choose Read project file if you have a draft' : ''}.
          </p>
          <code className="demo-command">
            <DemoCommand />
          </code>
          <p>
            {onDemo ? (
              <button
                type="button"
                className="action action-main"
                onClick={onDemo}
              >
                Try in Terminal
              </button>
            ) : (
              <a className="action action-main" href={projectDemoUrl}>
                Try in Terminal
              </a>
            )}
          </p>
        </section>
      )}
      {project.demo && (
        <p>
          <NewTab href={project.demo}>Open the {project.title} demo</NewTab>
        </p>
      )}
      {project.source && !thisSite && (
        <p>
          <NewTab href={project.source}>
            View source
            {new URL(project.source).hostname === 'github.com' && ' on GitHub'}
          </NewTab>
        </p>
      )}
    </>
  );
}

/** The page has a shorter work history, because /experience/ holds the rest. */
function Profile({
  content,
  level,
  embedded,
  onProjects,
}: {
  content: Content;
  level: number;
  embedded: boolean;
  onProjects?: () => void;
}) {
  // Sections that are still one sentence share a short list at the end, so
  // that the page leads with what is there.
  const soon = (['Skills', 'Experience', 'CV'] as const).filter(
    (key) => typeof content[key] === 'string',
  );
  return (
    <>
      <p className="role">{content.Role}</p>
      <ul className="evidence" role="list">
        {content.email && (
          <li>
            <EmailLink email={content.email} className="action action-main" />
          </li>
        )}
        {typeof content.CV !== 'string' && (
          <li>
            <CvLink cv={content.CV} className="action action-main" />
          </li>
        )}
        <li>
          <NewTab href="https://github.com/essarebano" className="action">
            github.com/essarebano
          </NewTab>
        </li>
      </ul>
      <Heading level={level} className="section-title">
        Work
      </Heading>
      <ul className="cards" role="list">
        {content.Projects.map((project) => (
          <li key={project.slug}>
            <Picture project={project} />
            <div>
              <Heading level={level + 1} className="project-title">
                {onProjects ? (
                  <button
                    type="button"
                    className="text-link"
                    onClick={onProjects}
                  >
                    {project.title}
                  </button>
                ) : (
                  <a href={projectRoute(project)}>{project.title}</a>
                )}
              </Heading>
              <p>{project.summary}</p>
            </div>
          </li>
        ))}
      </ul>
      {typeof content.Skills !== 'string' && (
        <>
          <Heading level={level} className="section-title">
            Skills
          </Heading>
          <Skills groups={content.Skills} level={level + 1} />
        </>
      )}
      {typeof content.Experience !== 'string' && (
        <Heading level={level} className="section-title">
          Experience
        </Heading>
      )}
      {typeof content.Experience === 'string' ? undefined : embedded ? (
        <Jobs jobs={content.Experience} level={level + 1} />
      ) : (
        <>
          <ul>
            {content.Experience.map((job, i) => (
              <li key={i}>
                {job.role}, {job.company}, <Period job={job} />
              </li>
            ))}
          </ul>
          <a className="standalone" href="/experience/">
            Read the full experience
          </a>
        </>
      )}
      {soon.length > 0 && (
        <>
          <Heading level={level} className="section-title">
            Coming next
          </Heading>
          <ul>
            {soon.map((key) => (
              <li key={key}>{content[key] as string}</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Resume({ cv }: { cv: Content['CV'] }) {
  if (typeof cv === 'string') return <p>{cv}</p>;
  return (
    <>
      <p>
        <CvLink cv={cv} />
      </p>
      <p>
        Updated <Month value={cv.updated} />
      </p>
      <p>
        Prefer to read it here? See the <a href="/about/">profile and skills</a>{' '}
        or the <a href="/experience/">full experience</a>.
      </p>
    </>
  );
}

export function Article({
  content,
  route,
  embedded = false,
  onDemo,
  onArchitecture,
  onProjects,
}: {
  content: Content;
  route: string;
  embedded?: boolean;
  onProjects?: () => void;
  onDemo?: () => void;
  onArchitecture?: OpenArchitecture;
}) {
  const level = embedded ? 2 : 1;
  const project = content.Projects.find((item) => projectRoute(item) === route);
  const profile = route === '/about/';
  const projects = route === '/projects/';
  return (
    <article className="portfolio">
      <Heading level={level}>
        {profile ? content.name : pageTitles(content)[route]}
      </Heading>
      {profile && (
        <Profile
          content={content}
          level={level + 1}
          embedded={embedded}
          onProjects={onProjects}
        />
      )}
      {!profile && !project && !projects && (
        <p className="role">
          {content.name} · {content.Role}
        </p>
      )}
      {route === '/experience/' &&
        (typeof content.Experience === 'string' ? (
          <p>{content.Experience}</p>
        ) : (
          <Jobs jobs={content.Experience} level={level + 1} />
        ))}
      {route === '/resume/' && <Resume cv={content.CV} />}
      {(route === '/experience/' || route === '/resume/') && content.email && (
        <p>
          <EmailLink email={content.email} className="action action-main" />
        </p>
      )}
      {project && <ProjectDetails project={project} level={level + 1} />}
      {projects && (
        // Safari drops the list role when the bullets are hidden.
        <ul className="projects" role="list">
          {content.Projects.map((item) => (
            <li key={item.slug}>
              <Heading level={level + 1} className="project-title">
                {embedded ? (
                  item.title
                ) : (
                  <a className="standalone" href={projectRoute(item)}>
                    {item.title}
                  </a>
                )}
              </Heading>
              {embedded ? (
                <ProjectDetails
                  project={item}
                  level={level + 2}
                  onDemo={onDemo}
                  onArchitecture={onArchitecture}
                />
              ) : (
                <>
                  <Summary project={item} />
                  <Picture project={item} />
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {project && !embedded && (
        <p className="more">
          <a className="standalone" href="/projects/">
            All projects
          </a>
        </p>
      )}
      {embedded && (
        <p>
          <NewTab href={route}>
            {profile ? 'Profile' : 'Projects'} web page
          </NewTab>
        </p>
      )}
    </article>
  );
}
