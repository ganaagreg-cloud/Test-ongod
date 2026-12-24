import { saveContactsRequestSchema, type SiteContacts } from '@ongod/shared';
import { Button, Input, Notice, useToast } from '@ongod/ui-web';
import { useEffect, useState } from 'react';
import { useSiteContentActions } from '../../api/queries';
import { errorText } from '../../components/Modal';
import { mn } from '../../i18n/mn';

const t = mn.appSettings.contacts;
const FIELDS = ['email', 'phone', 'facebook', 'instagram'] as const;
type Field = (typeof FIELDS)[number];
const TYPES = { email: 'email', phone: 'tel', facebook: 'url', instagram: 'url' } as const;

const fieldsOf = (saved: SiteContacts): Record<Field, string> => ({
  email: saved.email ?? '',
  phone: saved.phone ?? '',
  facebook: saved.facebook ?? '',
  instagram: saved.instagram ?? '',
});

/** Contact details in the app's Тусламж and on the website (ADR-0130). Empty = not shown. */
export function ContactsEditor({
  saved,
  onUnsaved,
}: {
  saved: SiteContacts;
  onUnsaved: (value: boolean) => void;
}) {
  const toast = useToast();
  const { saveContacts } = useSiteContentActions();
  const [fields, setFields] = useState(() => fieldsOf(saved));
  const [bad, setBad] = useState<readonly Field[]>([]);
  const [error, setError] = useState<string>();
  const before = fieldsOf(saved);
  const unsaved = FIELDS.some((name) => fields[name].trim() !== before[name]);

  useEffect(() => onUnsaved(unsaved), [unsaved, onUnsaved]);

  async function save() {
    setError(undefined);
    // The server's own rules, so each wrong field says what it wants.
    const parsed = saveContactsRequestSchema.safeParse(fields);
    if (!parsed.success) {
      const wrong = parsed.error.issues.map((issue) => issue.path[0]);
      setBad(FIELDS.filter((name) => wrong.includes(name)));
      return;
    }
    setBad([]);
    try {
      const { contacts } = await saveContacts.mutateAsync(parsed.data);
      setFields(fieldsOf(contacts));
      toast.show(mn.common.saved, { tone: 'success' });
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <>
      <p className="admin-hint">{t.intro}</p>
      <div className="admin-card">
        {FIELDS.map((name) => (
          <Input
            key={name}
            label={t.fields[name].label}
            hint={t.fields[name].hint}
            error={bad.includes(name) ? t.fields[name].error : undefined}
            type={TYPES[name]}
            value={fields[name]}
            maxLength={300}
            onChange={(event) => setFields((all) => ({ ...all, [name]: event.target.value }))}
          />
        ))}
      </div>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div className="admin-settings__bar">
        <Button onClick={() => void save()} loading={saveContacts.isPending} disabled={!unsaved}>
          {mn.common.save}
        </Button>
        <span className="admin-hint" aria-live="polite">
          {unsaved ? mn.appSettings.text.unsaved : null}
        </span>
      </div>
    </>
  );
}
