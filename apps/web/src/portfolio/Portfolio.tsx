import { Article, type ArchitectureView } from './Article';
import { portfolio } from './data';

export default function Portfolio({
  view,
  onDemo,
  onArchitecture,
  onProjects,
  onTerminal,
}: {
  view: 'profile' | 'projects';
  onDemo: () => void;
  onArchitecture: (view: ArchitectureView) => void;
  onProjects: () => void;
  onTerminal: () => void;
}) {
  return (
    <Article
      content={portfolio}
      route={view === 'profile' ? '/about/' : '/projects/'}
      onDemo={onDemo}
      onArchitecture={onArchitecture}
      onProjects={onProjects}
      onTerminal={onTerminal}
      embedded
    />
  );
}
