import { Article, type ArchitectureView } from './Article';
import { portfolio } from './data';

export default function Portfolio({
  view,
  onDemo,
  onArchitecture,
}: {
  view: 'profile' | 'projects';
  onDemo: () => void;
  onArchitecture: (view: ArchitectureView) => void;
}) {
  return (
    <Article
      content={portfolio}
      route={view === 'profile' ? '/about/' : '/projects/'}
      onDemo={onDemo}
      onArchitecture={onArchitecture}
      embedded
    />
  );
}
