import type { ReactNode } from 'react';
import { cx } from '../../utils/cx.ts';
import styles from './SectionHeader.module.css';

export type ModuleTone = 'catalog' | 'requests' | 'admin';

export interface SectionHeaderProps {
  title: ReactNode;
  /** Index-tab colour of the owning module. */
  tone: ModuleTone;
  /** Short real code shown on the index tab, e.g. a catalog category code ("FAC"). */
  code?: string;
  description?: ReactNode;
  /** Right-aligned summary or actions (counts, buttons). */
  aside?: ReactNode;
  level?: 1 | 2;
  className?: string;
}

/**
 * Signature element of the price-book world: a page/section title sitting on a
 * heavy rule in the module's index-tab colour, with an optional tab carrying
 * the section's real code.
 */
export function SectionHeader({
  title,
  tone,
  code,
  description,
  aside,
  level = 1,
  className,
}: SectionHeaderProps) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <header className={cx(styles.header, styles[tone], styles[`level${level}`], className)}>
      <div className={styles.main}>
        {code && <span className={styles.tab}>{code}</span>}
        <div className={styles.text}>
          <Heading className={styles.title}>{title}</Heading>
          {description && <p className={styles.description}>{description}</p>}
        </div>
      </div>
      {aside && <div className={styles.aside}>{aside}</div>}
    </header>
  );
}
