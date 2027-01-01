// @ottili/foundation-customization-ui — subpath "./customization/primitives" (internal)
//
// The four components this job ships share three things: a live region, a section root that
// carries the appearance classes, and a focus-ring style. Rather than duplicate the DOM shape
// across four files (and let them drift), the helpers live here. They are not part of the
// public surface — nothing in `index.ts` re-exports them.
//
// SSR-safe: no `window`/`document` at import time. The `useAnnounce` hook is the only thing
// that touches the DOM, and it is only reached inside a React render.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { appearanceClass, type LivePoliteness } from './a11y.js';
import type { Appearance } from '@ottili/foundation-design/themes';

/** A polite or assertive live region. Empty when `message` is empty so the DOM stays clean. */
export const LiveRegion = (props: {
  readonly id: string;
  readonly politeness?: LivePoliteness;
  readonly message: string;
}): ReactNode => {
  const { id, politeness = 'polite', message } = props;
  if (message === '') return null;
  return (
    <div
      id={id}
      role="status"
      aria-live={politeness}
      aria-atomic="true"
      className="ottili-live-region"
    >
      {message}
    </div>
  );
};

/** A section root carrying the appearance classes and an optional ref. */
export const Section = (props: {
  readonly children: ReactNode;
  readonly appearance?: Appearance;
  readonly className?: string;
  readonly ref?: ((instance: HTMLElement | null) => void) | { current: HTMLElement | null } | null;
  readonly 'aria-label'?: string;
  readonly id?: string;
}): ReactNode => {
  const { children, appearance, className, ...rest } = props;
  const classes = ['ottili-section', appearance ? appearanceClass(appearance) : '', className ?? '']
    .filter(Boolean)
    .join(' ');
  return (
    <section {...rest} className={classes}>
      {children}
    </section>
  );
};

/**
 * Announce a string to the live region. Returns `announce(message)`; calling it with an empty
 * string clears the region. The hook owns one region per component, so two announcements in
 * the same tick collapse to the last one — which is the behaviour a screen reader needs.
 */
export const useAnnounce = (): ((message: string) => void) => {
  const [message, setMessage] = useState<string>('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );
  return (next: string) => {
    setMessage('');
    if (timer.current !== null) clearTimeout(timer.current);
    if (next === '') return;
    timer.current = setTimeout(() => setMessage(next), 50);
  };
};

export const liveRegionOf = (component: string): string => `${component}-live-region`;
