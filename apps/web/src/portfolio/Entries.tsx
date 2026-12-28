import type { ReactNode } from 'react';
import type { CvFile, Job, SkillGroup } from '../../build/content';
import { logos } from './logos.ts';

// Shared by the static pages, the desktop windows and Terminal.

export function Heading({
  level,
  className,
  id,
  children,
}: {
  level: number;
  className?: string;
  id?: string;
  children: ReactNode;
}) {
  const Tag = ('h' + level) as 'h1' | 'h2' | 'h3' | 'h4' | 'h5';
  return (
    <Tag className={className} id={id}>
      {children}
    </Tag>
  );
}

export function Bullets({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export function Month({ value }: { value: string }) {
  const [year, month] = value.split('-');
  return <time dateTime={value}>{months[Number(month) - 1] + ' ' + year}</time>;
}

export function Period({ job: { start, end } }: { job: Job }) {
  return (
    <>
      <Month value={start} /> to{' '}
      {end === 'present' ? 'present' : <Month value={end} />}
    </>
  );
}

export function Jobs({ jobs, level }: { jobs: Job[]; level: number }) {
  return jobs.map((job, i) => (
    <section className="entry" key={i}>
      <Heading level={level} className="entry-title">
        {job.role}, {job.company}
      </Heading>
      <p className="entry-detail">
        <Period job={job} />
        {job.location && ' · ' + job.location}
      </p>
      <Bullets items={job.highlights} />
    </section>
  ));
}

/** Starts an email in the visitor's own app, with only the address filled in. */
export function EmailLink({
  email,
  className,
}: {
  email: string;
  className?: string;
}) {
  return (
    <a className={className} href={'mailto:' + email}>
      Send me an email
    </a>
  );
}

/** Sits beside the name of a tool, so it says nothing itself. */
export function Logo({ name }: { name: string }) {
  const file = Object.hasOwn(logos, name) ? logos[name] : undefined;
  return (
    file && (
      <img
        className="logo"
        data-theme="light"
        src={`/logos/${file}.svg`}
        alt=""
        width="24"
        height="24"
        loading="lazy"
        decoding="async"
      />
    )
  );
}

/** A row of tools with their logos. A project shows them smaller, as tags. */
export function Tools({ names, tags }: { names: string[]; tags?: boolean }) {
  return (
    // Safari drops the list role when the bullets are hidden.
    <ul
      className={tags ? 'tools tags' : 'tools'}
      role="list"
      aria-label={tags ? 'Built with' : undefined}
    >
      {names.map((name) => (
        // Many logos are nearly black, so the pill stays light in the dark theme.
        <li key={name} data-theme="light">
          <Logo name={name} />
          <span>{name}</span>
        </li>
      ))}
    </ul>
  );
}

/** Terminal leaves out the logos, runs the names together and adds the notes. */
export function Skills({
  groups,
  level,
  plain = false,
}: {
  groups: SkillGroup[];
  level: number;
  plain?: boolean;
}) {
  return groups.map(({ title, note, skills }) => (
    <section className={plain ? 'entry' : 'skill-group'} key={title}>
      <Heading level={level} className="entry-title">
        {title}
      </Heading>
      {plain ? (
        <>
          <ul className="skills" role="list">
            {skills.map((skill, i) => (
              <li key={i}>{skill}</li>
            ))}
          </ul>
          {note && <p>{note}</p>}
        </>
      ) : (
        <Tools names={skills} />
      )}
    </section>
  ));
}

export function fileSize(bytes: number) {
  const kilobytes = Math.max(1, Math.round(bytes / 1024));
  return kilobytes < 1024
    ? kilobytes + ' KB'
    : (kilobytes / 1024).toFixed(1) + ' MB';
}

export function CvLink({
  cv,
  className = 'standalone',
}: {
  cv: CvFile;
  className?: string;
}) {
  return (
    <a className={className} href={'/' + cv.file} download>
      Download CV (PDF, {fileSize(cv.bytes)})
    </a>
  );
}
