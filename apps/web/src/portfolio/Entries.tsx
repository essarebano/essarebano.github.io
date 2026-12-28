import type { ReactNode } from 'react';
import type { CvFile, Job, SkillGroup } from '../../build/content';

// Shared by the static pages, the desktop windows and Terminal.

export function Heading({
  level,
  className,
  children,
}: {
  level: number;
  className?: string;
  children: ReactNode;
}) {
  const Tag = ('h' + level) as 'h1' | 'h2' | 'h3' | 'h4' | 'h5';
  return <Tag className={className}>{children}</Tag>;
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
      Get in touch
    </a>
  );
}

export function Skills({
  groups,
  level,
}: {
  groups: SkillGroup[];
  level: number;
}) {
  return groups.map(({ title, skills }) => (
    <section className="entry" key={title}>
      <Heading level={level} className="entry-title">
        {title}
      </Heading>
      <Bullets items={skills} />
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
