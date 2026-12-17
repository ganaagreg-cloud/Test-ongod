import { useId, useRef, type ClipboardEvent, type KeyboardEvent } from 'react';

const LENGTH = 6;

/**
 * The 6-digit email code as six boxes (ADR-0117): typing moves to the next box, Backspace on an
 * empty box goes back, and pasting the whole code fills every box. The value is one string.
 */
export function CodeBoxes({
  label,
  value,
  onChange,
  error,
  digitLabel,
  name = 'code',
}: {
  label: string;
  value: string;
  onChange: (code: string) => void;
  error?: string | undefined;
  digitLabel: (n: number) => string;
  name?: string;
}) {
  const id = useId();
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: LENGTH }, (_, i) => value[i] ?? '');

  const focus = (i: number) => boxes.current[Math.max(0, Math.min(LENGTH - 1, i))]?.focus();
  const set = (i: number, digit: string) => {
    const next = [...digits];
    next[i] = digit;
    onChange(next.join('').replace(/\s/g, ''));
  };

  const onInput = (i: number, raw: string) => {
    const only = raw.replace(/\D/g, '');
    if (only.length > 1) return fill(only);
    set(i, only);
    if (only) focus(i + 1);
  };

  const fill = (text: string) => {
    const code = text.replace(/\D/g, '').slice(0, LENGTH);
    if (!code) return;
    onChange(code);
    focus(code.length);
  };

  const onKeyDown = (i: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[i] && i > 0) {
      event.preventDefault();
      set(i - 1, '');
      focus(i - 1);
    } else if (event.key === 'ArrowLeft') focus(i - 1);
    else if (event.key === 'ArrowRight') focus(i + 1);
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    fill(event.clipboardData.getData('text'));
  };

  return (
    <fieldset
      className={error ? 'portal-codeboxes has-error' : 'portal-codeboxes'}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className="ui-field__label">{label}</legend>
      <div className="portal-codeboxes__row">
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              boxes.current[i] = el;
            }}
            name={i === 0 ? name : undefined}
            className={digit ? 'portal-codebox is-filled' : 'portal-codebox'}
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={i === 0 ? LENGTH : 1}
            aria-label={digitLabel(i + 1)}
            aria-invalid={error ? true : undefined}
            value={digit}
            onChange={(e) => onInput(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(i, e)}
            onPaste={onPaste}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>
      {error ? (
        <p id={`${id}-error`} className="ui-field__message is-error">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
