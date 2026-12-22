import type { ReactNode } from 'react';
import type { Block, Content, Project } from '../../build/content';
import { demoSlug, projectDemoUrl, projectRoute } from './demo.ts';
import { DemoCommand } from './DemoCommand.tsx';
import {
  Bullets,
  CvLink,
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

function NewTab({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      className="standalone"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children} (new tab)
    </a>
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

function ProjectDetails({
  project,
  level,
  onDemo,
}: {
  project: Project;
  level: number;
  onDemo?: () => void;
}) {
  return (
    <>
      <p>{project.summary}</p>
      <Heading level={level} className="section-title">
        Project notes
      </Heading>
      <Notes blocks={project.notes} level={level + 1} />
      {project.slug === demoSlug && (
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
              <button type="button" className="demo-action" onClick={onDemo}>
                Try in Terminal
              </button>
            ) : (
              <a className="demo-action" href={projectDemoUrl}>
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
      {project.source && (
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
}: {
  content: Content;
  level: number;
  embedded: boolean;
}) {
  return (
    <>
      <p className="role">{content.Role}</p>
      <NewTab href="https://github.com/essarebano">
        github.com/essarebano
      </NewTab>
      <Heading level={level} className="section-title">
        Skills
      </Heading>
      {typeof content.Skills === 'string' ? (
        <p>{content.Skills}</p>
      ) : (
        <Skills groups={content.Skills} level={level + 1} />
      )}
      <Heading level={level} className="section-title">
        Experience
      </Heading>
      {typeof content.Experience === 'string' ? (
        <p>{content.Experience}</p>
      ) : embedded ? (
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
      <Heading level={level} className="section-title">
        CV
      </Heading>
      <p>
        {typeof content.CV === 'string' ? (
          content.CV
        ) : (
          <CvLink cv={content.CV} />
        )}
      </p>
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
}: {
  content: Content;
  route: string;
  embedded?: boolean;
  onDemo?: () => void;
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
        <Profile content={content} level={level + 1} embedded={embedded} />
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
                />
              ) : (
                <p>{item.summary}</p>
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
            Open {profile ? 'profile' : 'projects'} page
          </NewTab>
        </p>
      )}
    </article>
  );
}
