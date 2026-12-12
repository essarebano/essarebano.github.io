import { Article } from './Article';
export default function Portfolio({ view }: { view: 'profile' | 'projects' }) {
  return (
    <Article
      content={__PORTFOLIO__}
      route={view === 'profile' ? '/about/' : '/projects/'}
      embedded
    />
  );
}
