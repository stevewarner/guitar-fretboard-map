'use client';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { SectionLabel } from '@/components/SectionLabel';
import ChevronRightIcon from '@/svgs/chevron-right.svg';

const DESKTOP_QUERY = '(min-width: 1024px)';
const PHONE_QUERY = '(max-width: 767px)';

// Literal class strings so Tailwind sees them: open width, and the
// pre-hydration default (collapsed between md and lg, open from lg).
const WIDTHS = {
  narrow: { open: 'md:w-44', initial: 'md:w-7 lg:w-44' },
  wide: { open: 'md:w-64', initial: 'md:w-7 lg:w-64' },
};

interface Props {
  label: string;
  width?: keyof typeof WIDTHS;
  children: ReactNode;
}

// Show/hide toggle around a section's left-rail nav (scales, lessons), on
// every screen size: open by default from lg up, closed below that (on a
// phone it opens inline above the page). The server can't know the viewport,
// so until hydration CSS picks the default, then state takes over from the
// same starting point — no flash either way. On a phone, following a link
// closes it again, since the open nav sits above the page content.
export function CollapsibleSideNav({
  label,
  width = 'narrow',
  children,
}: Props) {
  const [open, setOpen] = useState<boolean | null>(null);
  const navId = useId();
  const pathname = usePathname();
  const lastPathname = useRef(pathname);

  // Also resets to the default whenever the window crosses lg, so shrinking
  // a desktop window collapses it like a fresh load on a small screen would.
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync to the viewport after hydration, see above
    setOpen(desktop.matches);
    const onChange = (e: MediaQueryListEvent) => setOpen(e.matches);
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (pathname === lastPathname.current) return;
    lastPathname.current = pathname;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- closes the phone menu after navigating, see above
    if (window.matchMedia(PHONE_QUERY).matches) setOpen(false);
  }, [pathname]);

  const navVisibility =
    open === null ? 'hidden lg:block' : open ? 'block' : 'hidden';
  // Points left (collapse) while open, right (expand) while closed.
  const chevronRotation =
    open === null ? 'lg:rotate-180' : open ? 'rotate-180' : '';
  const toggleLabel =
    open === false
      ? `Show ${label.toLowerCase()} menu`
      : `Hide ${label.toLowerCase()} menu`;
  const asideWidth =
    open === null
      ? WIDTHS[width].initial
      : open
        ? WIDTHS[width].open
        : 'md:w-7';

  return (
    <aside className={`flex shrink-0 flex-col gap-3 ${asideWidth}`}>
      <div className="flex items-center justify-between gap-2">
        <SectionLabel className={navVisibility}>{label}</SectionLabel>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-controls={navId}
          aria-expanded={open ?? undefined}
          aria-label={toggleLabel}
          title={toggleLabel}
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-fg-secondary hover:bg-surface-sunken hover:text-fg"
        >
          <ChevronRightIcon
            width={16}
            height={16}
            aria-hidden="true"
            className={chevronRotation}
          />
        </button>
      </div>
      <div id={navId} className={navVisibility}>
        {children}
      </div>
    </aside>
  );
}
