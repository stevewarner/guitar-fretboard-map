import { Panel } from '@/components/Panel';
import { SectionLabel } from '@/components/SectionLabel';

const BLOCK = 'bg-line motion-safe:animate-pulse';

// Every block matches the size of what it stands in for in
// FreeformChordIdentifier (empty, 4 frets), so nothing moves when it loads.
export function FreeformChordIdentifierSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <div
        aria-hidden="true"
        className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px] lg:items-start"
      >
        <Panel>
          <SectionLabel className="mb-4">Freeform fretboard</SectionLabel>
          <div className="flex w-80 max-w-full items-start">
            <div className="relative aspect-[100/96] min-w-0 flex-1">
              <div
                className={`absolute inset-y-[16.5%] left-[16%] right-[19%] rounded ${BLOCK}`}
              />
            </div>
            <div className="shrink-0 pt-2">
              <div className={`h-[90px] w-[46px] rounded ${BLOCK}`} />
            </div>
          </div>
          <div className={`mt-4 h-4 w-32 rounded ${BLOCK}`} />
          <div className={`mt-4 h-10 w-20 rounded-full ${BLOCK}`} />
        </Panel>

        <div>
          <SectionLabel className="mb-4">Matches</SectionLabel>
          <p className="text-sm text-fg-secondary">
            Place some notes and press Check to see matches here.
          </p>
        </div>
      </div>
    </div>
  );
}
