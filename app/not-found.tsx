import type { NextPage } from 'next';
import { Link } from '@/components/Link';

const PageNotFound: NextPage = () => {
  return (
    <>
      <div className="absolute inset-x-0 flex h-3/5 flex-col items-center justify-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="size-32"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>

        <h1 className="text-9xl font-bold">404</h1>
        <p className="text-lg text-fg-secondary">Page not found</p>
        <Link href="/" className="mt-4 underline hover:text-fg">
          Go back home
        </Link>
      </div>
    </>
  );
};

export default PageNotFound;
