'use client';
import { useEffect, useRef } from 'react';
import { logMissingChordVisit } from '@/app/chord/actions';

interface Props {
  qualitySymbol: string;
}

export function LogMissingChordVisit({ qualitySymbol }: Props) {
  const logged = useRef(false);

  useEffect(() => {
    if (logged.current) return;
    logged.current = true;
    logMissingChordVisit(qualitySymbol);
  }, [qualitySymbol]);

  return null;
}
