'use client';
import { useEffect, useId } from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { STRING_LABELS, fingerLabel } from '@/app/utils/musicUtils';
import { RootSelect } from '@/components/RootSelect';
import { PillSelect } from '@/components/PillSelect';
import {
  ROOT_STRINGS,
  getValidFingersForString,
  type RootString,
  type ScalePosition,
} from '@/modules/scale/utils/scaleUtils';

interface PositionControlsProps {
  rootNote: string;
  rootPc: number;
  position: ScalePosition;
  // Root strings with no matching shape data for the current context —
  // rendered as disabled options rather than omitted, so the control's shape
  // stays stable as root/quality changes.
  disabledStrings?: number[];
  // Finger values that are geometrically valid but have no matching shape data
  // for the current root+string — rendered as disabled options rather than
  // omitted, so the control's shape stays stable as filters change.
  disabledFingers?: number[];
  // Overrides the finger-0 label regardless of the geometric open-string check.
  // Callers with real shape data (list and detail pages) know whether finger 0
  // actually means "open" or "stretch" for what's being shown; when omitted,
  // falls back to the geometric check (used by scale positions).
  fingerZeroLabel?: 'open' | 'stretch';
  // When true, each control offers an "Any" option (empty = no filter). Used by
  // the chord list to browse all qualities until a position is chosen.
  allowAny?: boolean;
  // The inversion on screen (0 = root position), on a chord page. Position
  // then means the bass string/finger, a String change keeps the inversion
  // and finger, a Position change drops it, and a URL inversion that didn't
  // resolve is removed so the URL matches what's shown.
  inversion?: number;
}

export function PositionControls({
  rootNote,
  rootPc,
  position,
  disabledStrings,
  disabledFingers,
  fingerZeroLabel,
  allowAny,
  inversion,
}: PositionControlsProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  const liveUpdateHintId = useId();
  const positionDisabledHintId = useId();

  const updateParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams || undefined);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const geometricFingers = getValidFingersForString(
    position.rootString,
    rootPc,
  );
  // An inversion's bass finger can fall outside the root's geometry (e.g. an
  // open slash chord's finger 0), so it's added rather than left unselectable.
  const validFingers =
    allowAny || geometricFingers.includes(position.rootFinger)
      ? geometricFingers
      : [...geometricFingers, position.rootFinger].sort((a, b) => a - b);

  // In allowAny mode the selects mirror the raw params so an absent param shows
  // as "Any" rather than the resolved default.
  const rawRoot = searchParams?.get('root') ?? '';
  const rawString = searchParams?.get('string') ?? '';
  const rawPosition = searchParams?.get('position') ?? '';

  // Intentionally scoped to position.rootFinger and inversion only — this
  // syncs the URL to a recomputed effective finger or inversion (e.g. after a
  // fallback elsewhere resolves an invalid one). Including
  // searchParams/updateParams would refire on every navigation, including the
  // one this effect itself causes, and risk a loop; allowAny is read once per
  // render via the early return, not something this effect needs to react to.
  useEffect(() => {
    if (allowAny) return;
    const changes: Record<string, string | null> = {};
    const urlPosition = searchParams?.get('position');
    if (urlPosition !== null && urlPosition !== String(position.rootFinger)) {
      changes.position = String(position.rootFinger);
    }
    const urlInversion = searchParams?.get('inversion');
    if (
      inversion !== undefined &&
      urlInversion !== null &&
      urlInversion !== String(inversion)
    ) {
      changes.inversion = inversion > 0 ? String(inversion) : null;
    }
    if (Object.keys(changes).length > 0) updateParams(changes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position.rootFinger, inversion]);

  return (
    <fieldset className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-0 p-0">
      <legend className="sr-only">Position</legend>
      <p id={liveUpdateHintId} className="sr-only">
        Changing these selections updates the diagram immediately.
      </p>
      <RootSelect
        id="key-select"
        value={allowAny ? rawRoot : rootNote}
        onChange={(value) =>
          updateParams({
            root: value || null,
            // A different root can invalidate the current position (e.g. a
            // fixed open-chord finger only matches its own root) — reset it
            // rather than leave a now-disabled option selected.
            ...(allowAny ? { position: null } : {}),
          })
        }
        describedBy={liveUpdateHintId}
        extraOption={allowAny ? { value: '', label: 'Any key' } : undefined}
      />

      <div className="flex items-center gap-2">
        <label className="text-sm text-fg-secondary" htmlFor="string-select">
          String
        </label>
        <PillSelect
          id="string-select"
          value={allowAny ? rawString : position.rootString}
          onChange={(e) =>
            updateParams({
              string: e.target.value || null,
              ...(inversion ? {} : { position: null }),
            })
          }
          aria-describedby={liveUpdateHintId}
        >
          {allowAny && <option value="">Any string</option>}
          {ROOT_STRINGS.map((s) => (
            <option key={s} value={s} disabled={disabledStrings?.includes(s)}>
              {STRING_LABELS[s]}
            </option>
          ))}
        </PillSelect>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-sm text-fg-secondary" htmlFor="position-select">
          Position
        </label>
        <PillSelect
          id="position-select"
          value={allowAny ? rawPosition : position.rootFinger}
          onChange={(e) =>
            updateParams({ position: e.target.value || null, inversion: null })
          }
          disabled={allowAny && !rawString}
          aria-describedby={
            allowAny && !rawString
              ? `${liveUpdateHintId} ${positionDisabledHintId}`
              : liveUpdateHintId
          }
        >
          {allowAny && <option value="">Any position</option>}
          {validFingers.map((f) => (
            <option key={f} value={f} disabled={disabledFingers?.includes(f)}>
              {fingerLabel(
                f,
                position.rootString,
                rootPc,
                f === 0 ? fingerZeroLabel : undefined,
              )}
            </option>
          ))}
        </PillSelect>
        {allowAny && !rawString && (
          <p id={positionDisabledHintId} className="sr-only">
            Choose a string first.
          </p>
        )}
      </div>
    </fieldset>
  );
}
