'use server';
import { sql } from '@vercel/postgres';
import { TAB_PATTERN } from '@/app/utils/validation';

export async function submitChordFeedback(
  shapeId: number,
  _prevState: { success: boolean; message: string },
  formData: FormData,
): Promise<{ success: boolean; message: string }> {
  if (!Number.isFinite(shapeId) || shapeId <= 0) {
    return { success: false, message: 'Invalid shape' };
  }
  const sentiment = formData.get('sentiment') as string | null;
  if (sentiment !== 'positive' && sentiment !== 'negative') {
    return { success: false, message: 'Please select a sentiment.' };
  }
  const description =
    (formData.get('description') as string | null)?.trim() || null;
  try {
    await sql.query(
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

  if (!tab || !TAB_PATTERN.test(tab)) {
    return {
      success: false,
      message:
        'Tab must be 6 comma-separated values containing only numbers and x',
    };
  }

  try {
    await sql.query(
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
export async function logMissingChordVisit(
  qualitySymbol: string,
  qualityFullName: string,
  intervals: number[],
): Promise<void> {
  try {
    await sql.query(
      `INSERT INTO chord_requests (chord_name, source, quality_symbol, intervals, visit_count)
       VALUES ($1, 'auto', $2, $3, 1)
       ON CONFLICT (quality_symbol) WHERE source = 'auto'
       DO UPDATE SET visit_count = chord_requests.visit_count + 1`,
      [qualityFullName, qualitySymbol, intervals],
    );
  } catch (e) {
    console.error('Error logging missing chord visit:', e);
  }
}
