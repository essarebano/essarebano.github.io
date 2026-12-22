// Original 32-unit desktop pictograms. The containing shortcut supplies the name.
const paper = '#fffdf4';
const blue = '#90c8eb';
const gold = '#ffd077';
const ink = '#192633';
const artwork = {
  terminal: (
    <>
      <path stroke="var(--icon-edge, #192633)" fill={ink} d="M2 4h28v23H2z" />
      <path fill={paper} d="M2 4h28v5H2z" />
      <path stroke="#99e7c5" d="m7 13 5 4-5 4m8 0h7" />
    </>
  ),
  profile: (
    <>
      <path fill={paper} d="M2 6h28v21H2z" />
      <path fill={blue} d="M6 22v-5h9v5z" />
      <path fill={gold} d="M8 11h5v5H8z" />
      <path d="M18 12h9m-9 4h9m-9 4h6" />
    </>
  ),
  projects: (
    <>
      <path fill={paper} d="M11 10V4h10v6z" />
      <path fill={gold} d="M2 9h28v18H2z" />
      <path fill="#ed9c57" d="M2 9h28v7l-14 3-14-3z" />
      <path fill={paper} d="M14 16h4v5h-4z" />
    </>
  ),
  files: (
    <>
      <path fill="#6fa4cb" d="M2 6h10l3 3h14v17H2z" />
      <path fill={paper} d="M5 11h21v10H5z" />
      <path fill={blue} d="M2 27V14h28v13z" />
    </>
  ),
  file: (
    <>
      <path fill={paper} d="M6 2h14l6 6v22H6z" />
      <path fill={blue} d="M20 2v6h6" />
      <path d="M11 14h10M11 19h10M11 24h6" />
    </>
  ),
  editor: (
    <>
      <path fill={paper} d="M5 2h15l5 5v22H5z" />
      <path fill={blue} d="M20 2v6h5" />
      <path d="M9 12h10M9 16h7M9 20h4" />
      <path fill={gold} d="M14 27l1-5L26 11l4 4-11 11z" />
      <path d="m23 14 4 4" />
    </>
  ),
  architecture: (
    <>
      <path
        fill="none"
        stroke="var(--icon-edge, #192633)"
        strokeWidth="3"
        d="M16 11v5H7v5m9-5h9v5"
      />
      <path fill={paper} d="M11 3h10v8H11z" />
      <path fill={blue} d="M2 21h10v7H2z" />
      <path fill={gold} d="M20 21h10v7H20z" />
    </>
  ),
  settings: (
    <>
      <path fill={paper} d="M3 3h26v26H3z" />
      <path d="M7 9h18M7 16h18M7 23h18" />
      <path fill={blue} d="M9 7h4v4H9zm10 7h4v4h-4zm-7 7h4v4h-4z" />
    </>
  ),
  desktop: (
    <>
      <path fill={paper} d="M5 2h22v25H5zM8 27h16v3H8z" />
      <path fill={blue} d="M8 5h16v13H8z" />
      <path d="M13 9v2m6-2v2m-6 2v1h6v-1m-1 9h6" />
    </>
  ),
};
export type IconName = keyof typeof artwork;
export const iconNames = Object.keys(artwork) as IconName[];
export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      className={'app-icon app-icon-' + name}
      width="100%"
      height="100%"
      viewBox="0 0 32 32"
      fill="none"
      stroke={ink}
      strokeWidth="2"
      strokeLinejoin="round"
    >
      {artwork[name]}
    </svg>
  );
}
