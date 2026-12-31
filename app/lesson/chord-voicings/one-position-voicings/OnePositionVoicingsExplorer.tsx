'use client';

import { useId, useMemo, useState } from 'react';
import { RootSelect } from '@/components/RootSelect';
import { ChordCard } from '@/components/FretboardChart';
import { parseNote } from '@/app/utils/noteSpelling';
import {
  MAJOR_SCALE_INTERVALS,
  getDiatonicChords,
  scaleRootName,
} from '@/modules/scale/utils/scaleUtils';
import { describeVoicing } from './describeVoicing';
import { OnePositionVoicingsOverlay } from './OnePositionVoicingsOverlay';

export interface DegreeVoicing {
  quality: string;
  // 0 = root position, otherwise which chord tone is in the bass (1st,
  // 2nd, 3rd inversion), same numbering as chord_shapes.inversion.
  inversion: number;
  bassString: number;
  bassFinger: number;
  tab: (number | 'x')[];
}

interface OnePositionVoicingsExplorerProps {
  defaultRoot: string;
  // The individual chord-card grid's voicings.
  cardVoicings: Record<number, DegreeVoicing>;
  // The merged, one-fretboard example's voicings below the cards. Kept
  // separate from cardVoicings since vi intentionally differs between the
  // 2: the card grid uses vi's 3rd inversion (same string 4, 1st finger
  // position as ii/iii/IV), the merged example keeps vi's plain
  // root-position shape on the 6th string, a genuinely different position.
  overlayVoicings: Record<number, DegreeVoicing>;
  // Semitone offsets of each quality's own chord tones above its root, e.g.
  // maj7 -> [0, 4, 7, 11] — same field the /chord page itself reads to work
  // out which pitch class is in the bass for a given inversion.
  qualityIntervals: Record<string, number[]>;
}

export function OnePositionVoicingsExplorer({
  defaultRoot,
  cardVoicings,
  overlayVoicings,
  qualityIntervals,
}: OnePositionVoicingsExplorerProps) {
  const [root, setRoot] = useState(defaultRoot);
  const selectId = useId();
  const key = scaleRootName(parseNote(root).pc, MAJOR_SCALE_INTERVALS);
  const chords = useMemo(
    () => getDiatonicChords(MAJOR_SCALE_INTERVALS, key) ?? [],
    [key],
  );
  const progressionChords = useMemo(
    () => chords.filter((chord) => cardVoicings[chord.degree]?.tab.length),
    [chords, cardVoicings],
  );

  return (
    <div className="mb-4">
      <RootSelect id={selectId} value={root} onChange={setRoot} label="Key" />
      <div className="mt-4 flex flex-wrap gap-6">
        {progressionChords.map((chord) => {
          const voicing = cardVoicings[chord.degree];
          const { bassPc, chordRootPc, label } = describeVoicing(
            chord,
            voicing,
            chords,
            qualityIntervals,
          );
          return (
            <ChordCard
              key={chord.degree}
              quality={voicing.quality}
              rootNote={chord.rootNote}
              rootPc={bassPc}
              labelRootPc={chordRootPc}
              rootString={voicing.bassString}
              rootFinger={voicing.bassFinger}
              tab={voicing.tab}
              label={label}
              inversion={voicing.inversion}
              showIntervals
            />
          );
        })}
      </div>
      <OnePositionVoicingsOverlay
        root={key}
        chords={progressionChords}
        keyChords={chords}
        voicings={overlayVoicings}
        qualityIntervals={qualityIntervals}
      />
    </div>
  );
}
