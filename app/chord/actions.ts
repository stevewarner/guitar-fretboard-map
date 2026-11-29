'use server';
import { query } from '@/app/utils/db';
import {
  MAX_CHORD_NAME_LENGTH,
  MAX_MESSAGE_LENGTH,
  TAB_PATTERN,
  isHoneypotFilled,
} from '@/app/utils/validation';
import {
  getQualityBySymbol,
  getShapesBySymbol,
} from '@/modules/chordv2/db/queries';

export async function submitChordFeedback(
  shapeId: number,
  _prevState: { success: boolean; message: string },
  formData: FormData,
): Promise<{ success: boolean; message: string }> {
  if (!Number.isFinite(shapeId) || shapeId <= 0) {
    return { success: false, message: 'Invalid shape' };
  }
  if (isHoneypotFilled(formData)) {
    return { success: true, message: 'Thank you for the feedback!' };
  }
  const sentiment = formData.get('sentiment') as string | null;
  if (sentiment !== 'positive' && sentiment !== 'negative') {
    return { success: false, message: 'Please select a sentiment.' };
  }
  const description =
    (formData.get('description') as string | null)?.trim() || null;
  if (description && description.length > MAX_MESSAGE_LENGTH) {
    return {
      success: false,
      message: `Notes are too long (max ${MAX_MESSAGE_LENGTH} characters).`,
    };
  }
  try {
    await query(
      `INSERT INTO chord_feedback (chord_shape_id, sentiment, description) VALUES ($1, $2, $3)`,
      [shapeId, sentiment, description],
    );
    return { success: true, message: 'Thank you for the feedback!' };
  } catch (e) {
    console.error('Error submitting chord feedback:', e);
    return { success: false, message: 'Failed to submit feedback' };
  }
}

type FormState = { success: boolean; message: string };

export async function submitChordRequest(
  prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const chordName =
    (formData.get('chordName') as string | null)?.trim() || null;
  const tab = (formData.get('tab') as string | null)?.trim() || '';

  if (isHoneypotFilled(formData)) {
    return { success: true, message: 'Request submitted — thank you!' };
  }
  if (chordName && chordName.length > MAX_CHORD_NAME_LENGTH) {
    return {
      success: false,
      message: `Chord name is too long (max ${MAX_CHORD_NAME_LENGTH} characters).`,
    };
  }
  if (!tab || !TAB_PATTERN.test(tab)) {
    return {
      success: false,
      message:
        'Tab must be 6 comma-separated values containing only numbers and x',
    };
  }

  try {
    await query(
      `INSERT INTO chord_requests (chord_name, tab) VALUES ($1, $2)`,
      [chordName, tab],
    );
    return { success: true, message: 'Request submitted — thank you!' };
  } catch (e) {
    console.error('Error submitting chord request:', e);
    return {
      success: false,
      message: 'Failed to submit request. Please try again.',
    };
  }
}

// Auto-logs a visit to a quality page with no seeded shapes yet — upserts on
// quality_symbol so repeat visits increment visit_count instead of piling up
// duplicate rows. Fire-and-forget from the client; failures are swallowed
// since this is best-effort telemetry, not a user-facing action.
//
// Takes only the symbol, and logs it only if it's a real quality that truly
// has no shapes, with the name/intervals read from the database: anyone can
// call a server action, so trusting client-sent values would let a script
// fill chord_requests with made-up rows. This caps it at one row per quality.
export async function logMissingChordVisit(
  qualitySymbol: string,
): Promise<void> {
  try {
    if (typeof qualitySymbol !== 'string' || qualitySymbol.length > 30) return;
    const quality = await getQualityBySymbol(qualitySymbol);
    if (!quality) return;
    if ((await getShapesBySymbol(quality.symbol)).length > 0) return;

    await query(
      `INSERT INTO chord_requests (chord_name, source, quality_symbol, intervals, visit_count)
       VALUES ($1, 'auto', $2, $3, 1)
       ON CONFLICT (quality_symbol) WHERE source = 'auto'
       DO UPDATE SET visit_count = chord_requests.visit_count + 1`,
      [quality.full_name, quality.symbol, quality.intervals],
    );
  } catch (e) {
    console.error('Error logging missing chord visit:', e);
  }
}
