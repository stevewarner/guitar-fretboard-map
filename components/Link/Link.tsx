import NextLink from 'next/link';
import { type ComponentProps } from 'react';

type LinkProps = Omit<ComponentProps<typeof NextLink>, 'prefetch'>;

export function Link(props: LinkProps) {
  return <NextLink {...props} prefetch={false} />;
}
