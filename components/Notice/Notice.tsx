import type { ReactNode } from 'react';
import ErrorIcon from '@/svgs/exclamation-circle.svg';
import InfoIcon from '@/svgs/info-circle.svg';
import WarningIcon from '@/svgs/exclamation-triangle.svg';

const VARIANTS = {
  info: {
    label: 'Notice',
    Icon: InfoIcon,
    background: 'bg-accent-subtle',
    iconColor: 'text-accent',
  },
  warning: {
    label: 'Warning',
    Icon: WarningIcon,
    background: 'bg-warning-subtle',
    iconColor: 'text-warning',
  },
  error: {
    label: 'Error',
    Icon: ErrorIcon,
    background: 'bg-error-subtle',
    iconColor: 'text-error',
  },
};

interface NoticeProps {
  status?: keyof typeof VARIANTS;
  // Set when the notice appears in response to something the user did, so
  // screen readers announce it. Leave off for one that loads with the page.
  live?: boolean;
  children: ReactNode;
}

export function Notice({
  status = 'info',
  live = false,
  children,
}: NoticeProps) {
  const { label, Icon, background, iconColor } = VARIANTS[status];
  const liveRole = status === 'error' ? 'alert' : 'status';

  return (
    <div
      role={live ? liveRole : 'note'}
      className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm text-fg ${background}`}
    >
      <Icon
        aria-hidden="true"
        height={20}
        width={20}
        className={`shrink-0 ${iconColor}`}
      />
      <div className="min-w-0">
        <span className="sr-only">{label}: </span>
        {children}
      </div>
    </div>
  );
}
