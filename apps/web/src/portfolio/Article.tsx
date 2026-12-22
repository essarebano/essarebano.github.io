import { projectDemoUrl } from './demo.ts';
import { DemoCommand } from './DemoCommand.tsx';
import type { Content } from '../../build/content';

export const routes = {
  '/about/': 'About',
  '/experience/': 'Experience',
  '/projects/': 'Projects',
  '/projects/portfolio-os/': 'Portfolio OS',
  '/resume/': 'CV',
} as const;
export type Route = keyof typeof routes;

export function Article({
  content,
  route,
  embedded = false,
  onDemo,
}: {
  content: Content;
  route: Route;
  embedded?: boolean;
  onDemo?: () => void;
}) {
  const Heading = embedded ? 'h2' : 'h1';
  const Subheading = embedded ? 'h3' : 'h2';
  const about = route === '/about/';
  const project = route === '/projects/' || route === '/projects/portfolio-os/';
  return (
    <article className="portfolio">
      <Heading>
        {about ? content.name : project ? content.Project : routes[route]}
      </Heading>
      {about && (
        <>
          <p className="role">{content.Role}</p>
          <a
            className="standalone"
            href="https://github.com/essarebano"
            target="_blank"
            rel="noopener noreferrer"
          >
            github.com/essarebano (new tab)
          </a>
          <Subheading>Skills</Subheading>
          <p>{content.Skills}</p>
        </>
      )}
      {(about || route === '/experience/') && (
        <>
          {about && <Subheading>Experience</Subheading>}
          <p>{content.Experience}</p>
        </>
      )}
      {(about || route === '/resume/') && (
        <>
          {about && <Subheading>CV</Subheading>}
          <p>{content.CV}</p>
        </>
      )}
      {project && (
        <>
          <p>{content.Overview}</p>
          {route === '/projects/' && !embedded ? (
            <a className="standalone" href="/projects/portfolio-os/">
              View project notes
            </a>
          ) : (
            <>
              <Subheading>Project notes</Subheading>
              <p>{content['Case study']}</p>
              <Subheading>Try it</Subheading>
              <p>
                Read the bundled file in Terminal. Press Run on the example
                {onDemo
                  ? ' or choose Read project file if you have a draft'
                  : ''}
                .
              </p>
              <code className="demo-command">
                <DemoCommand />
              </code>
              <p>
                {onDemo ? (
                  <button
                    type="button"
                    className="demo-action"
                    onClick={onDemo}
                  >
                    Try in Terminal
                  </button>
                ) : (
                  <a className="demo-action" href={projectDemoUrl}>
                    Try in Terminal
                  </a>
                )}
              </p>
              <a
                className="standalone"
                href="https://github.com/essarebano/essarebano.github.io"
                target="_blank"
                rel="noopener noreferrer"
              >
                View source on GitHub (new tab)
              </a>
            </>
          )}
        </>
      )}
      {embedded && (
        <p>
          <a
            className="standalone"
            href={project ? '/projects/portfolio-os/' : '/about/'}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open {project ? 'project' : 'profile'} in a new tab
          </a>
        </p>
      )}
      {!embedded && !about && (
        <p>
          <a className="standalone" href="/about/">
            About {content.name}
          </a>
        </p>
      )}
    </article>
  );
}
