'use server';
import { query } from '@/app/utils/db';
import { MAX_MESSAGE_LENGTH, isHoneypotFilled } from '@/app/utils/validation';

type Sentiment = 'positive' | 'negative';

export interface FeedbackState {
  success: boolean;
  message: string;
}

export async function submitFeedback(
  _prevState: FeedbackState,
  formData: FormData,
): Promise<FeedbackState> {
  const message = (formData.get('description') as string) || '';
  const sentiment = formData.get('sentiment') as Sentiment | null;

  if (isHoneypotFilled(formData))
    return { success: true, message: 'Thanks for your feedback!' };

  if (!sentiment || !['positive', 'negative'].includes(sentiment))
    return { success: false, message: 'Please select a sentiment.' };
  if (!message?.trim())
    return { success: false, message: 'Please enter your feedback.' };
  if (message.trim().length > MAX_MESSAGE_LENGTH)
    return {
      success: false,
      message: `Message is too long (max ${MAX_MESSAGE_LENGTH} characters).`,
    };

  try {
    await query('INSERT INTO feedback (message, sentiment) VALUES ($1, $2)', [
      message.trim(),
      sentiment || null,
    ]);
    return { success: true, message: 'Thanks for your feedback!' };
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('Error saving feedback:', e);
    return {
      success: false,
      message: 'Something went wrong. Please try again.',
    };
  }
}
