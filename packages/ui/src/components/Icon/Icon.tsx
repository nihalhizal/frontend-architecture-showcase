import type { SVGProps } from 'react';
import { ICON_PATHS, type IconName } from './icon-paths.tsx';

export type { IconName };

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  name: IconName;
  /** Pixel size; defaults to 1.25em so icons scale with surrounding text. */
  size?: number | string;
  /** Accessible name. Without it the icon is decorative and hidden from assistive tech. */
  label?: string;
}

export function Icon({ name, size = '1.25em', label, ...rest }: IconProps) {
  const a11y = label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true, focusable: false } as const);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...a11y}
      {...rest}
    >
      {ICON_PATHS[name]}
    </svg>
  );
}
