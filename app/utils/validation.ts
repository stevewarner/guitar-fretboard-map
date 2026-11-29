export const TAB_PATTERN =
  /^(?:[0-9x]{6}|(x|[0-9]|1\d|2[0-4]|)(,(x|[0-9]|1\d|2[0-4]|)){5})$/;

// Caps on free-text form fields, enforced server-side (the form's maxLength
// only stops honest browsers).
export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_CHORD_NAME_LENGTH = 100;

// A field real users never see or fill (components/HoneypotField). A
// submission with it filled is a bot: the action reports success without
// writing anything, so the bot has no signal to adapt to.
export const HONEYPOT_FIELD = 'website';

export const isHoneypotFilled = (formData: FormData) =>
  Boolean(formData.get(HONEYPOT_FIELD));
