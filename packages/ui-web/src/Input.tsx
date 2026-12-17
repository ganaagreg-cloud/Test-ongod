import { useId, type InputHTMLAttributes } from 'react';
import type { IconName } from '@ongod/tokens';
import { cx } from './cx';
import { Icon } from './Icon';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  /** Shown below the field in the danger color; also marks the field invalid. */
  error?: string | undefined;
  hint?: string | undefined;
  /** A small icon inside the field, at the start (decorative). */
  icon?: IconName | undefined;
}

export function Input({ label, error, hint, icon, id, className, ...rest }: InputProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;
  const field = (
    <input
      id={inputId}
      className="ui-field__input"
      aria-invalid={error ? true : undefined}
      aria-describedby={message ? messageId : undefined}
      {...rest}
    />
  );
  return (
    <div className={cx('ui-field', error && 'has-error', className)}>
      <label className="ui-field__label" htmlFor={inputId}>
        {label}
      </label>
      {icon ? (
        <span className="ui-field__control">
          <Icon name={icon} size="small" className="ui-field__icon" />
          {field}
        </span>
      ) : (
        field
      )}
      {message && (
        <p id={messageId} className={cx('ui-field__message', error && 'is-error')}>
          {message}
        </p>
      )}
    </div>
  );
}
