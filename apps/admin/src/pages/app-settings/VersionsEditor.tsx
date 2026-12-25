import { saveAppVersionsRequestSchema, type AppVersions } from '@ongod/shared';
import { Button, Input, Notice, useToast } from '@ongod/ui-web';
import { useEffect, useState } from 'react';
import { useSiteContentActions } from '../../api/queries';
import { ConfirmDialog, errorText } from '../../components/Modal';
import { mn } from '../../i18n/mn';

const t = mn.appSettings.versions;
const PLATFORMS = ['ios', 'android'] as const;
const KINDS = ['latest', 'minimum'] as const;
type Name = `${(typeof PLATFORMS)[number]}.${(typeof KINDS)[number]}`;
const NAMES = PLATFORMS.flatMap((p) => KINDS.map((k): Name => `${p}.${k}`));

const fieldsOf = (saved: AppVersions): Record<Name, string> => ({
  'ios.latest': saved.ios.latest ?? '',
  'ios.minimum': saved.ios.minimum ?? '',
  'android.latest': saved.android.latest ?? '',
  'android.minimum': saved.android.minimum ?? '',
});

/** ADR-0132: the newest version (a card in older apps) and the oldest one that still opens. */
export function VersionsEditor({
  saved,
  onUnsaved,
}: {
  saved: AppVersions;
  onUnsaved: (value: boolean) => void;
}) {
  const toast = useToast();
  const { saveVersions } = useSiteContentActions();
  const [fields, setFields] = useState(() => fieldsOf(saved));
  const [bad, setBad] = useState<readonly Name[]>([]);
  const [error, setError] = useState<string>();
  const [blocking, setBlocking] = useState(false);
  const before = fieldsOf(saved);
  const unsaved = NAMES.some((name) => fields[name].trim() !== before[name]);

  useEffect(() => onUnsaved(unsaved), [unsaved, onUnsaved]);

  const parse = () =>
    saveAppVersionsRequestSchema.safeParse({
      ios: { latest: fields['ios.latest'], minimum: fields['ios.minimum'] },
      android: { latest: fields['android.latest'], minimum: fields['android.minimum'] },
    });

  async function send() {
    const { versions } = await saveVersions.mutateAsync(parse().data!);
    setFields(fieldsOf(versions));
    toast.show(mn.common.saved, { tone: 'success' });
  }

  async function save() {
    setError(undefined);
    // The server's own rules, so each wrong field says what it wants.
    const parsed = parse();
    if (!parsed.success) {
      const wrong = parsed.error.issues.map((issue) => issue.path.join('.'));
      setBad(NAMES.filter((name) => wrong.includes(name)));
      return;
    }
    setBad([]);
    // A new minimum locks people out: ask first.
    if (
      PLATFORMS.some(
        (p) => (parsed.data[p].minimum ?? '') !== before[`${p}.minimum`] && parsed.data[p].minimum,
      )
    ) {
      setBlocking(true);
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
      <p className="admin-hint">{t.check}</p>
      {PLATFORMS.map((platform) => (
        <div key={platform} className="admin-card">
          <h2 className="admin-card__title">{t.platforms[platform]}</h2>
          {KINDS.map((kind) => {
            const name: Name = `${platform}.${kind}`;
            return (
              <Input
                key={name}
                label={t[kind]}
                hint={t[`${kind}Hint`]}
                error={bad.includes(name) ? t[`${kind}Error`] : undefined}
                value={fields[name]}
                maxLength={14}
                onChange={(event) => setFields((all) => ({ ...all, [name]: event.target.value }))}
              />
            );
          })}
        </div>
      ))}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div className="admin-settings__bar">
        <Button onClick={() => void save()} loading={saveVersions.isPending} disabled={!unsaved}>
          {mn.common.save}
        </Button>
        <span className="admin-hint" aria-live="polite">
          {unsaved ? mn.appSettings.text.unsaved : null}
        </span>
      </div>
      <ConfirmDialog
        open={blocking}
        title={t.blockTitle}
        text={t.blockText}
        confirmLabel={t.block}
        tone="destructive"
        onClose={() => setBlocking(false)}
        onConfirm={send}
      />
    </>
  );
}
