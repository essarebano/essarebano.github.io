import { Article } from './Article';
export default function Portfolio({
  view,
  onDemo,
}: {
  view: 'profile' | 'projects';
  onDemo: () => void;
}) {
  return (
    <Article
      content={__PORTFOLIO__}
      route={view === 'profile' ? '/about/' : '/projects/'}
      onDemo={onDemo}
      embedded
    />
  );
}
