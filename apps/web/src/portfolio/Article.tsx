import type { ReactNode } from 'react';
import type { Block, Content, Project } from '../../build/content';
import {
  caseStudyRoute,
  demoSlug,
  projectDemoUrl,
  projectRoute,
} from './demo.ts';
import { DemoCommand } from './DemoCommand.tsx';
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
} from './Entries.tsx';
import { profiles } from './profiles.ts';

/** The articles, once there are any. Until then the section is one sentence. */
export const articles = ({ caseStudies }: Content) =>
  typeof caseStudies === 'object' ? caseStudies : [];

/** Every static page and its title, in the order of the sitemap. */
export const pageTitles = (content: Content): Record<string, string> => ({
  '/about/': 'Profile',
  '/experience/': 'Experience',
  '/projects/': 'Projects',
  ...Object.fromEntries(
    content.Projects.map((project) => [projectRoute(project), project.title]),
  ),
  '/resume/': 'CV',
  ...Object.fromEntries(
    articles(content).map((item) => [caseStudyRoute(item), item.title]),
  ),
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
      {project.tools.length > 0 && <Tools names={project.tools} tags />}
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

const initials = (name: string) => {
  const words = name.split(' ');
  return words[0][0] + (words.length > 1 ? words.at(-1)![0] : '');
};

/** Puts the logo beside the main tool, where the introduction names it. */
function Intro({ content }: { content: Content }) {
  const text = content.intro ?? content.Role + '.';
  const tool = content.mainSkills[0];
  const at = tool ? text.indexOf(tool) : -1;
  if (at < 0) return <p className="role">{text}</p>;
  const [first] = tool.split(' ');
  return (
    <p className="role">
      {text.slice(0, at)}
      <strong>
        <span className="named">
          <Logo name={tool} /> {first}
        </span>
        {tool.slice(first.length)}
      </strong>
      {text.slice(at + tool.length)}
    </p>
  );
}

/** Every way to reach the owner. It ends the profile and the project pages. */
function Contact({
  content: { email, CV },
  level,
  embedded,
}: {
  content: Content;
  level: number;
  embedded: boolean;
}) {
  const SocialLink = embedded ? NewTab : 'a';
  return (
    <section>
      <Heading level={level} className="section-title">
        Get in touch
      </Heading>
      {email && (
        <p>
          <EmailLink email={email} className="standalone" />.
          {typeof CV === 'string' && ' Want my CV? Just ask.'}
        </p>
      )}
      {typeof CV !== 'string' && (
        <p>
          <CvLink cv={CV} />
        </p>
      )}
      <ul className="social" role="list">
        {Object.entries(profiles).map(([name, href]) => (
          <li key={name}>
            <SocialLink href={href} className="social-link">
              <Logo name={name} /> {name}
            </SocialLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One simple page: hello, tools, work and how to get in touch. */
function Profile({
  content,
  level,
  embedded,
  onProjects,
  onTerminal,
}: {
  content: Content;
  level: number;
  embedded: boolean;
  onProjects?: () => void;
  onTerminal?: () => void;
}) {
  const { email, Skills: groups, Experience, caseStudies } = content;
  const title = (text: string, id?: string) => (
    <Heading level={level + 1} className="section-title" id={id}>
      {text}
    </Heading>
  );
  return (
    <div className="profile">
      <span className="avatar" aria-hidden="true">
        {initials(content.name)}
      </span>
      <Heading level={level} className="hello">
        <span>Hey, I’m</span> <span className="mark">{content.name}</span>!
      </Heading>
      <Intro content={content} />
      <div className="actions">
        {email && <EmailLink email={email} className="action action-main" />}
        {!embedded && (
          <a className="action" href="/desktop.html">
            Try my desktop
          </a>
        )}
      </div>

      {typeof groups !== 'string' && (
        <>
          {title('Tech stack')}
          {content.skillsIntro && <p>{content.skillsIntro}</p>}
          {content.mainSkills.length > 0 ? (
            <>
              <Tools names={content.mainSkills} />
              <details>
                <summary>
                  <span>See everything I’ve used</span>
                </summary>
                <Skills groups={groups} level={level + 2} />
              </details>
            </>
          ) : (
            <Skills groups={groups} level={level + 2} />
          )}
          <div className="hammy">
            <img
              src="/hammy.png"
              alt="Hammy, a grumpy pixel-art hamster"
              width="64"
              height="64"
              loading="lazy"
              decoding="async"
            />
            <p>
              Questions about these?{' '}
              {onTerminal ? (
                <button
                  type="button"
                  className="text-link"
                  onClick={onTerminal}
                >
                  Ask in the Terminal
                </button>
              ) : (
                <a href="/terminal.html">Ask in the Terminal</a>
              )}
            </p>
          </div>
        </>
      )}

      {typeof Experience !== 'string' && (
        <>
          {title('Experience')}
          {embedded ? (
            <Jobs jobs={Experience} level={level + 2} />
          ) : (
            <>
              <ul>
                {Experience.map((job, i) => (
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
        </>
      )}

      {title('Projects')}
      <ul className="cards" role="list">
        {content.Projects.map((project) => (
          <li key={project.slug}>
            {project.image && (
              <img
                src={'/' + project.image.file}
                alt=""
                width="960"
                height="540"
                loading="lazy"
                decoding="async"
              />
            )}
            <div>
              <Heading level={level + 2} className="entry-title">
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
              {/* The rest of the summary is on the page of the project. */}
              <p>{project.summary.split(/(?<=[.!?])\s/)[0]}</p>
            </div>
            {project.tools.length > 0 && <Tools names={project.tools} tags />}
          </li>
        ))}
      </ul>

      {caseStudies &&
        title('Case studies', embedded ? undefined : 'case-studies')}
      {typeof caseStudies === 'string' && <p>{caseStudies}</p>}
      {typeof caseStudies === 'object' && (
        <ul className="cards" role="list">
          {caseStudies.map((item) => (
            <li key={item.slug}>
              <div>
                <Heading level={level + 2} className="entry-title">
                  {embedded ? (
                    <NewTab href={caseStudyRoute(item)} className="">
                      {item.title}
                    </NewTab>
                  ) : (
                    <a href={caseStudyRoute(item)}>{item.title}</a>
                  )}
                </Heading>
                <p>{item.summary}</p>
              </div>
              {item.tools.length > 0 && <Tools names={item.tools} tags />}
            </li>
          ))}
        </ul>
      )}

      <Contact content={content} level={level + 1} embedded={embedded} />
    </div>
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
  onTerminal,
}: {
  content: Content;
  route: string;
  embedded?: boolean;
  onProjects?: () => void;
  onTerminal?: () => void;
  onDemo?: () => void;
  onArchitecture?: OpenArchitecture;
}) {
  const level = embedded ? 2 : 1;
  const project = content.Projects.find((item) => projectRoute(item) === route);
  const study = articles(content).find(
    (item) => caseStudyRoute(item) === route,
  );
  const profile = route === '/about/';
  const projects = route === '/projects/';
  return (
    <article className="portfolio">
      {profile ? (
        <Profile
          content={content}
          level={level}
          embedded={embedded}
          onProjects={onProjects}
          onTerminal={onTerminal}
        />
      ) : (
        <Heading level={level}>{pageTitles(content)[route]}</Heading>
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
                  {item.tools.length > 0 && <Tools names={item.tools} tags />}
                  <Picture project={item} />
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {study && (
        <>
          <p>{study.summary}</p>
          {study.tools.length > 0 && <Tools names={study.tools} tags />}
          <Notes blocks={study.body} level={level + 1} />
          {content.email && (
            <p>
              <EmailLink email={content.email} className="action action-main" />
            </p>
          )}
          <p className="more">
            <a className="standalone" href="/about/#case-studies">
              All case studies
            </a>
          </p>
        </>
      )}
      {project && !embedded && (
        <p className="more">
          <a className="standalone" href="/projects/">
            All projects
          </a>
        </p>
      )}
      {(project || projects) && (
        <Contact content={content} level={level + 1} embedded={embedded} />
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
