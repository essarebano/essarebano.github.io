import { Article } from './Article';
import { portfolio } from './data';

export default function Portfolio({
  view,
  onDemo,
}: {
  view: 'profile' | 'projects';
  onDemo: () => void;
}) {
  return (
    <Article
      content={portfolio}
      route={view === 'profile' ? '/about/' : '/projects/'}
      onDemo={onDemo}
      embedded
    />
  );
}
