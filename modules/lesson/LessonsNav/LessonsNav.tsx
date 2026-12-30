'use client';
import { Link } from '@/components/Link';
import { usePathname } from 'next/navigation';

import { LESSON_PARTS } from '@/modules/lesson/lessons';

export function LessonsNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Lessons">
      <div className="space-y-4">
        {LESSON_PARTS.map((part) => {
          const partHref = `/lesson/${part.slug}`;
          const isActivePart =
            pathname.startsWith(`${partHref}/`) || pathname === partHref;

          return (
            <div key={part.slug}>
              <p
                className={`text-xs font-semibold uppercase tracking-widest ${
                  isActivePart ? 'text-fg' : 'text-fg-secondary'
                }`}
              >
                {part.title}
              </p>
              <ul className="mt-1 space-y-0.5">
                {part.lessons.map((lesson) => {
                  const href = `${partHref}/${lesson.slug}`;
                  const isActive = pathname === href;
                  return (
                    <li key={lesson.slug}>
                      <Link
                        href={href}
                        aria-current={isActive ? 'page' : undefined}
                        className={`block border-l-2 py-2 pl-3 text-sm transition-colors ${
                          isActive
                            ? 'border-current font-medium'
                            : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-current'
                        }`}
                      >
                        {lesson.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
