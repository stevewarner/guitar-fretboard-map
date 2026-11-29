import { HONEYPOT_FIELD } from '@/app/utils/validation';

// Spam trap for public forms: hidden from sight, keyboard and screen readers,
// but present in the HTML that form-filling bots read. See isHoneypotFilled.
export function HoneypotField() {
  return (
    <div hidden aria-hidden="true">
      <label>
        Leave this field empty
        <input
          type="text"
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </label>
    </div>
  );
}
