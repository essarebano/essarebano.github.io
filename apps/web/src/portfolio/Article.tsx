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
}: {
  content: Content;
  route: Route;
  embedded?: boolean;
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
          <a href="https://github.com/essarebano">github.com/essarebano</a>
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
            <a href="/projects/portfolio-os/">View project notes</a>
          ) : (
            <>
              <Subheading>Project notes</Subheading>
              <p>{content['Case study']}</p>
              <Subheading>Try it</Subheading>
              <p>
                Save a file named <code>hello.txt</code> in Text editor. Open
                Terminal and enter <code>cat hello.txt</code> to read it.
              </p>
              <a href="https://github.com/essarebano/essarebano.github.io">
                View source on GitHub
              </a>
            </>
          )}
        </>
      )}
      {embedded && (
        <p>
          <a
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
          <a href="/about/">About {content.name}</a>
        </p>
      )}
    </article>
  );
}
