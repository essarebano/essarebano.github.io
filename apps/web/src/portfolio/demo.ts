/** The project with a Terminal demo. Its address has been shared, so it stays. */
export const demoSlug = 'portfolio-os';
export const projectFile = '/portfolio/Projects/PortfolioOS.txt';
export const demoCommand = 'cat ' + projectFile;
export const projectDemoUrl = '/terminal.html?demo=project';

export const projectRoute = ({ slug }: { slug: string }) =>
  '/projects/' + slug + '/';
export const caseStudyRoute = ({ slug }: { slug: string }) =>
  '/case-studies/' + slug + '/';
