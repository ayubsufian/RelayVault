import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { navigate } from '../../lib/navigation';

export const RouteLink = ({
  href,
  children,
  className = '',
  onClick,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode }) => (
  <a
    href={href}
    className={'rounded-sm font-semibold text-relay-deep underline decoration-relay/40 underline-offset-4 hover:decoration-relay focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-relay ' + className}
    onClick={(event) => {
      onClick?.(event);
      if (
        !event.defaultPrevented &&
        event.button === 0 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey
      ) {
        event.preventDefault();
        navigate(href || '/');
      }
    }}
    {...props}
  >
    {children}
  </a>
);
