import { Button, Input, Notice, useToast } from '@ongod/ui-web';
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { PageHeader } from '../components/bits';
import { mn } from '../i18n/mn';

/**
 * ADR-0110: the signed-in admin changes the own password (the current one is asked). The server
 * ends the account's other sessions; this one stays.
 */
export function ChangePasswordPage() {
  const t = mn.changePassword;
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (next !== repeat) {
      setError(t.mismatch);
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      await api('/me/change-password', {
        method: 'POST',
        body: { currentPassword: current, newPassword: next },
      });
      setCurrent('');
      setNext('');
      setRepeat('');
      toast.show(t.done, { tone: 'success' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : mn.common.errorGeneric);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <PageHeader title={t.title} subtitle={t.text} />
      <form
        className="admin-card admin-auth__form"
        onSubmit={(event) => void submit(event)}
        noValidate
      >
        <Input
          label={t.current}
          type="password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          autoComplete="current-password"
          required
        />
        <Input
          label={t.next}
          type="password"
          value={next}
          onChange={(event) => setNext(event.target.value)}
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
          disabled={current === '' || next.length < 8 || repeat === ''}
        >
          {t.submit}
        </Button>
      </form>
    </>
  );
}
