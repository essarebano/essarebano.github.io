import { demoSlug } from './demo';

// The build replaces every mention of __PORTFOLIO__ with the whole text, so
// name it once.
export const portfolio = __PORTFOLIO__;

// The build fails without this project.
export const demoProject = portfolio.Projects.find(
  ({ slug }) => slug === demoSlug,
)!;
