import type { ReactNode } from 'react';

/**
 * Authored icon set (20×20 grid, 1.75 stroke, round joins). Drawn for this
 * project, so there are no third-party icon licences to track.
 */
export const ICON_PATHS = {
  search: (
    <>
      <circle cx="9" cy="9" r="5.25" />
      <path d="M13 13l4 4" />
    </>
  ),
  plus: <path d="M10 4.5v11M4.5 10h11" />,
  minus: <path d="M4.5 10h11" />,
  check: <path d="M4.5 10.5 8 14l7.5-8" />,
  x: <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />,
  'chevron-down': <path d="M5.5 8 10 12.5 14.5 8" />,
  'chevron-up': <path d="M5.5 12 10 7.5l4.5 4.5" />,
  'chevron-right': <path d="M8 5.5 12.5 10 8 14.5" />,
  'chevron-left': <path d="M12 5.5 7.5 10l4.5 4.5" />,
  sort: <path d="M7 8l3-3 3 3M7 12l3 3 3-3" />,
  'sort-asc': <path d="M10 15.5v-11M6 8.5l4-4 4 4" />,
  'sort-desc': <path d="M10 4.5v11M6 11.5l4 4 4-4" />,
  alert: (
    <>
      <path d="M10 3.5 17.5 16.5h-15z" />
      <path d="M10 8.5v3.5M10 14.25v.01" />
    </>
  ),
  info: (
    <>
      <circle cx="10" cy="10" r="7.25" />
      <path d="M10 9v4.75M10 6.5v.01" />
    </>
  ),
  'check-circle': (
    <>
      <circle cx="10" cy="10" r="7.25" />
      <path d="M6.75 10.25 9 12.5l4.25-4.75" />
    </>
  ),
  catalog: (
    <>
      <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H14v11.5H5.5A1.5 1.5 0 0 0 4 16z" />
      <path d="M4 16a1.5 1.5 0 0 0 1.5 1.5H14v-3" />
      <path d="M14 5.5h2v3h-2" />
    </>
  ),
  requests: (
    <>
      <path d="M5 4.5h10v12.5H5z" />
      <path d="M7.75 3h4.5v2.5h-4.5zM7.5 9h5M7.5 11.75h5M7.5 14.5h3" />
    </>
  ),
  approvals: (
    <>
      <path d="M7.5 3.5h5l-1 6h-3z" />
      <path d="M4 12.5h12V15H4zM3.5 17.5h13" />
    </>
  ),
  admin: (
    <>
      <path d="M3.5 6h3M10.5 6h6M3.5 14h7M14.5 14h2" />
      <circle cx="8.5" cy="6" r="2" />
      <circle cx="12.5" cy="14" r="2" />
    </>
  ),
  flag: <path d="M5 17.5v-14M5 4h9.5L12.5 7.5l2 3.5H5" />,
  menu: <path d="M3.5 6h13M3.5 10h13M3.5 14h13" />,
  sun: (
    <>
      <circle cx="10" cy="10" r="3.25" />
      <path d="M10 2.5v1.75M10 15.75v1.75M2.5 10h1.75M15.75 10h1.75M4.7 4.7l1.25 1.25M14.05 14.05l1.25 1.25M4.7 15.3l1.25-1.25M14.05 5.95l1.25-1.25" />
    </>
  ),
  moon: <path d="M15.75 12.25A6.25 6.25 0 0 1 7.75 4.25a6.25 6.25 0 1 0 8 8z" />,
  trash: <path d="M4 6h12M8 6V4h4v2M5.75 6l.75 10.5h7l.75-10.5M8.5 9v4.5M11.5 9v4.5" />,
  refresh: (
    <>
      <path d="M15.75 8A6.25 6.25 0 1 0 16 11.5" />
      <path d="M16 3.75V8h-4.25" />
    </>
  ),
  activity: <path d="M2.5 10h3.5l2-5.5 4 11 2-5.5h3.5" />,
  inbox: (
    <>
      <path d="M3.5 11 5.5 4.5h9l2 6.5v4.5h-13z" />
      <path d="M3.5 11h4l1 2h3l1-2h4" />
    </>
  ),
  user: (
    <>
      <circle cx="10" cy="7" r="3" />
      <path d="M4.25 16.75a5.75 5.75 0 0 1 11.5 0" />
    </>
  ),
  external: <path d="M11.5 4h4.5v4.5M16 4l-7 7M14 11.5V16H4V6h4.5" />,
  'sign-out': <path d="M8 4H4v12h4M12.5 6.5L16 10l-3.5 3.5M16 10H8" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICON_PATHS;

export const ICON_NAMES = Object.keys(ICON_PATHS) as IconName[];
