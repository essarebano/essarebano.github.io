export const profiles = {
  GitHub: 'https://github.com/essarebano',
  LinkedIn: 'https://www.linkedin.com/in/essarebano/',
};

const home = profiles.GitHub + '/essarebano.github.io';
const files = home + '/blob/main/';
/** Where the source of this site can be read */
export const repository = {
  home,
  files,
  architecture: files + 'docs/portfolio-os/ARCHITECTURE.md',
  decisions: home + '/tree/main/docs/decisions',
};
