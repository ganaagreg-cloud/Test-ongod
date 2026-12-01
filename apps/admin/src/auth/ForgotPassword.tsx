import { Button, Input, Notice } from '@ongod/ui-web';
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { mn } from '../i18n/mn';
import { AuthFrame } from './LoginPage';

/**
 * ADR-0110: the admin forgot the password. Two steps with the endpoints the members use: the
 * e-mail address gets a 6-digit code (always the same answer, whether or not the account exists),
 * then the code and a new password. A reset ends every session of the account.
 */
export function ForgotPasswordPage({ onBack }: { onBack: () => void }) {
  const t = mn.forgotPassword;
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const fail = (err: unknown) =>
    setError(err instanceof ApiError ? err.message : mn.common.errorGeneric);

  async function sendCode(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(undefined);
    try {
      await api('/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
        auth: false,
      });
      setStep('code');
    } catch (err) {
      fail(err);
    } finally {
      setPending(false);
    }
  }

  async function reset(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (password !== repeat) {
      setError(t.mismatch);
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      await api('/auth/reset-password', {
        method: 'POST',
        body: { email: email.trim(), code: code.trim(), newPassword: password },
        auth: false,
      });
      setStep('done');
    } catch (err) {
      fail(err);
    } finally {
      setPending(false);
    }
  }

  if (step === 'done') {
    return (
      <AuthFrame title={t.title}>
        <Notice tone="success">{t.done}</Notice>
        <Button onClick={onBack}>{t.back}</Button>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title={t.title} text={step === 'email' ? t.text : t.sentText}>
      {step === 'email' ? (
        <form className="admin-auth__form" onSubmit={(event) => void sendCode(event)} noValidate>
          <Input
            label={t.email}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            autoFocus
          />
          {error ? <Notice tone="danger">{error}</Notice> : null}
          <Button type="submit" loading={pending} disabled={email.trim() === ''}>
            {t.sendCode}
          </Button>
          <Button variant="ghost" onClick={onBack}>
            {t.back}
          </Button>
        </form>
      ) : (
        <form className="admin-auth__form" onSubmit={(event) => void reset(event)} noValidate>
          <Input
            label={t.code}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            autoFocus
          />
          <Input
            label={t.newPassword}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            hint={t.hint}
            required
          />
          <Input
            label={t.repeat}
            type="password"
            value={repeat}
            onChange={(event) => setRepeat(event.target.value)}
            autoComplete="new-password"
            required
          />
          {error ? <Notice tone="danger">{error}</Notice> : null}
          <Button
            type="submit"
            loading={pending}
            disabled={code.trim().length !== 6 || password.length < 8 || repeat === ''}
          >
            {t.submit}
          </Button>
          <Button variant="ghost" onClick={onBack}>
            {t.back}
          </Button>
        </form>
      )}
    </AuthFrame>
  );
}
