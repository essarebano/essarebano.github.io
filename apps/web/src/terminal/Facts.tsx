import type { ComponentType } from 'react';
import { portfolio } from '../portfolio/data';
import { projectRoute } from '../portfolio/demo';
import { CvLink, Jobs, Skills } from '../portfolio/Entries';
import './facts.css';

const {
  skillsIntro,
  mainSkills,
  Skills: skills,
  Experience: experience,
  CV: cv,
} = portfolio;

/** What the portfolio commands print, from the same text as the pages. */
export function Facts({
  command,
  PageLink,
}: {
  command: 'projects' | 'skills' | 'experience' | 'resume';
  PageLink: ComponentType<{ href: string }>;
}) {
  if (command === 'projects')
    return (
      <ul className="facts" role="list">
        {portfolio.Projects.map((project) => (
          <li key={project.slug}>
            {project.title} · {project.summary}{' '}
            <PageLink href={projectRoute(project)} />
          </li>
        ))}
      </ul>
    );
  const [entries, href] = {
    skills: [
      typeof skills === 'string' ? (
        skills
      ) : (
        <>
          {skillsIntro && <p>{skillsIntro}</p>}
          {mainSkills.length > 0 && (
            <p className="intro">{mainSkills.join(' · ')}</p>
          )}
          <Skills groups={skills} level={3} plain />
        </>
      ),
      '/about/',
    ] as const,
    experience: [
      typeof experience === 'string' ? (
        experience
      ) : (
        <Jobs jobs={experience} level={3} />
      ),
      '/experience/',
    ] as const,
    resume: [
      typeof cv === 'string' ? cv : <CvLink cv={cv} />,
      '/resume/',
    ] as const,
  }[command];
  return (
    <div className="facts">
      {entries} <PageLink href={href} />
    </div>
  );
}
