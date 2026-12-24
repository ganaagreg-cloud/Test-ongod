import { announcementIsOn, type Announcement } from '@ongod/shared';
import { Button, Input, Notice, Textarea, useToast } from '@ongod/ui-web';
import { useEffect, useState } from 'react';
import { useSiteContentActions } from '../../api/queries';
import { ConfirmDialog, errorText } from '../../components/Modal';
import { mn } from '../../i18n/mn';
import {
  formatDate,
  todayUlaanbaatar,
  toUlaanbaatarIso,
  ulaanbaatarInputToDate,
} from '../../lib/format';

const t = mn.appSettings.announcement;

const fieldsOf = (saved: Announcement | null) => ({
  title: saved?.title ?? '',
  text: saved?.text ?? '',
  // The last day it is shown, in Ulaanbaatar; empty = until removed.
  until: saved?.endsAt ? toUlaanbaatarIso(new Date(saved.endsAt)).slice(0, 10) : '',
});

const statusOf = (saved: Announcement | null) => {
  if (!saved) return t.none;
  if (!announcementIsOn(saved, new Date())) return t.ended;
  return saved.endsAt ? t.shownUntil(formatDate(saved.endsAt)) : t.shown;
};

/** The card on the app's Нүүр (ADR-0130), and once, if asked, a push to everyone signed in. */
export function AnnouncementEditor({
  saved,
  onUnsaved,
}: {
  saved: Announcement | null;
  onUnsaved: (value: boolean) => void;
}) {
  const toast = useToast();
  const { saveAnnouncement, removeAnnouncement } = useSiteContentActions();
  const [fields, setFields] = useState(() => fieldsOf(saved));
  const [push, setPush] = useState(false);
  const [error, setError] = useState<string>();
  const [asking, setAsking] = useState<'push' | 'remove'>();
  const title = fields.title.trim();
  const text = fields.text.trim();
  const before = fieldsOf(saved);
  const unsaved =
    title !== before.title || text !== before.text || fields.until !== before.until || push;

  useEffect(() => onUnsaved(unsaved), [unsaved, onUnsaved]);

  const change = (patch: Partial<typeof fields>) => setFields((all) => ({ ...all, ...patch }));

  async function send() {
    const end = fields.until ? ulaanbaatarInputToDate(`${fields.until}T23:59`) : undefined;
    await saveAnnouncement.mutateAsync({ title, text, endsAt: end?.toISOString() ?? null, push });
    toast.show(push ? t.savedAndSent : mn.common.saved, { tone: 'success' });
    setPush(false);
  }

  async function save() {
    setError(undefined);
    if (title === '' || text === '') {
      setError(t.required);
      return;
    }
    if (fields.until !== '' && fields.until < todayUlaanbaatar()) {
      setError(t.past);
      return;
    }
    if (push) {
      setAsking('push');
      return;
    }
    try {
      await send();
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <>
      <p className="admin-hint">{t.intro}</p>
      <p className="admin-hint">{t.storeHint}</p>
      <div className="admin-card">
        <Input
          label={t.title}
          value={fields.title}
          maxLength={80}
          onChange={(event) => change({ title: event.target.value })}
        />
        <Textarea
          label={t.text}
          value={fields.text}
          rows={4}
          maxLength={500}
          onChange={(event) => change({ text: event.target.value })}
        />
        <Input
          label={t.until}
          hint={t.untilHint}
          type="date"
          min={todayUlaanbaatar()}
          value={fields.until}
          onChange={(event) => change({ until: event.target.value })}
        />
        <label className="admin-check">
          <input
            type="checkbox"
            checked={push}
            onChange={(event) => setPush(event.target.checked)}
          />
          <span>{t.push}</span>
        </label>
      </div>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div className="admin-settings__bar">
        <Button
          onClick={() => void save()}
          loading={saveAnnouncement.isPending}
          disabled={!unsaved}
        >
          {push ? t.saveAndSend : mn.common.save}
        </Button>
        {saved ? (
          <Button variant="secondary" onClick={() => setAsking('remove')}>
            {t.remove}
          </Button>
        ) : null}
        <span className="admin-hint" aria-live="polite">
          {unsaved ? mn.appSettings.text.unsaved : statusOf(saved)}
        </span>
      </div>
      <ConfirmDialog
        open={asking === 'push'}
        title={t.pushTitle}
        text={t.pushText}
        confirmLabel={t.saveAndSend}
        onClose={() => setAsking(undefined)}
        onConfirm={send}
      />
      <ConfirmDialog
        open={asking === 'remove'}
        title={t.removeTitle}
        text={t.removeText}
        confirmLabel={t.remove}
        tone="destructive"
        onClose={() => setAsking(undefined)}
        onConfirm={async () => {
          await removeAnnouncement.mutateAsync();
          setFields(fieldsOf(null));
          setPush(false);
          setError(undefined);
          toast.show(t.removed, { tone: 'success' });
        }}
      />
    </>
  );
}
