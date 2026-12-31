import { LessonsNav } from '@/modules/lesson/LessonsNav';
import { CollapsibleSideNav } from '@/components/CollapsibleSideNav';
import { Link } from '@/components/Link';
import { Notice } from '@/components/Notice';
import { LessonPager } from '@/modules/lesson/LessonPager';

export default function LessonsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col gap-4 md:flex-row md:gap-8">
      {/* The lesson list nav renders before the lesson content in the DOM
          (below), so the root layout's "Skip to main content" link lands
          here rather than at the actual lesson — this second, page-scoped
          skip link gets keyboard/screen-reader users past it too. */}
      <a
        href="#lesson-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg"
      >
        Skip to lesson content
      </a>
      <CollapsibleSideNav label="Lessons" width="wide">
        <LessonsNav />
      </CollapsibleSideNav>
      <div
        id="lesson-content"
        tabIndex={-1}
        className="flex min-w-0 flex-1 flex-col outline-none"
      >
        {/* nosnippet keeps this message out of search result descriptions. */}
        <div data-nosnippet className="mb-6">
          <Notice>
            Lessons are currently under construction. Please leave{' '}
            <Link href="/feedback" className="underline">
              feedback
            </Link>{' '}
            if you spot anything.
          </Notice>
        </div>
        {/* Every lesson page is a bare fragment, so these are each page's
        top-level elements (h2s, paragraphs, chart grids, ...) — space-y here
        is the one place that sets section spacing for every lesson page. */}
        <div className="mb-8 space-y-8">{children}</div>
        <LessonPager />
      </div>
    </div>
  );
}
