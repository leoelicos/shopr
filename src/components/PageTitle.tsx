import type { ReactNode } from 'react';

/**
 * Sets the document title (React 19 hoists <title> into <head>) and renders the
 * page's single h1. tabIndex -1 lets route changes move focus here.
 */
export function PageTitle({
  title,
  children,
  className = 'page-title',
}: {
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <>
      <title>{`${title} · shopr`}</title>
      <h1 className={className} tabIndex={-1} data-route-focus>
        {children ?? title}
      </h1>
    </>
  );
}
