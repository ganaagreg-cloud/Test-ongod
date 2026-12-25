import { useQuery } from '@tanstack/react-query';
import type { SiteImageSlot, SiteSection, SiteText, SiteTextKind } from '@ongod/shared';
import { defaultHelp } from '@ongod/shared/default-help';
import { defaultTerms } from '@ongod/shared/default-terms';
import { Badge, Button, Input, Notice, Skeleton, Textarea, useToast } from '@ongod/ui-web';
import { useCallback, useEffect, useState } from 'react';
import { siteContentQuery, useSiteContentActions } from '../api/queries';
import { LoadError, PageHeader } from '../components/bits';
import { CoverCard } from '../components/CoverCard';
import { LeaveGuard } from '../components/LeaveGuard';
import { ConfirmDialog, errorText } from '../components/Modal';
import { mn } from '../i18n/mn';
import { formatDateTime } from '../lib/format';
import { AnnouncementEditor } from './app-settings/AnnouncementEditor';
import { ContactsEditor } from './app-settings/ContactsEditor';
import { VersionsEditor } from './app-settings/VersionsEditor';

const t = mn.appSettings;
const TABS = ['images', 'announcement', 'terms', 'help', 'contacts', 'versions'] as const;
type Tab = (typeof TABS)[number];
type FormTab = Exclude<Tab, 'images'>;
const DEFAULTS: Record<SiteTextKind, SiteSection[]> = { terms: defaultTerms, help: defaultHelp };

/** ADR-0129, ADR-0130: the pictures and texts of the app, changed without a release. */
export function AppSettingsPage() {
  const content = useQuery(siteContentQuery());
  const [tab, setTab] = useState<Tab>('images');
  const [unsaved, setUnsaved] = useState<Partial<Record<FormTab, boolean>>>({});
  const onUnsaved = useCallback(
    (tab: FormTab, value: boolean) => setUnsaved((all) => ({ ...all, [tab]: value })),
    [],
  );
  const onAnnouncement = useCallback((v: boolean) => onUnsaved('announcement', v), [onUnsaved]);
  const onContacts = useCallback((v: boolean) => onUnsaved('contacts', v), [onUnsaved]);
  const onVersions = useCallback((v: boolean) => onUnsaved('versions', v), [onUnsaved]);
  const data = content.data;

  return (
    <>
      <LeaveGuard uploading={false} unsaved={Object.values(unsaved).includes(true)} />
      <PageHeader title={t.title} />
      <div role="tablist" aria-label={t.tabsLabel} className="admin-tabs">
        {TABS.map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            id={`settings-tab-${value}`}
            aria-controls={`settings-${value}`}
            aria-selected={tab === value}
            className="admin-tab"
            onClick={() => setTab(value)}
          >
            {t.tabs[value]}
          </button>
        ))}
      </div>
      {content.error && !data ? (
        <LoadError error={content.error} onRetry={() => void content.refetch()} />
      ) : null}
      {content.isPending ? <Skeleton width="70%" /> : null}
      {/* Every panel stays mounted, so switching tabs keeps what was typed. */}
      {data
        ? TABS.map((value) => (
            <section
              key={value}
              id={`settings-${value}`}
              role="tabpanel"
              aria-labelledby={`settings-tab-${value}`}
              className="admin-settings"
              hidden={tab !== value}
            >
              {value === 'images' ? (
                <>
                  <p className="admin-hint">{t.images.intro}</p>
                  <div className="admin-settings__images">
                    {(['front', 'home'] as const).map((slot) => (
                      <ImageCard
                        key={slot}
                        slot={slot}
                        url={data.images[slot]}
                        refetch={content.refetch}
                      />
                    ))}
                  </div>
                </>
              ) : value === 'announcement' ? (
                <AnnouncementEditor saved={data.announcement} onUnsaved={onAnnouncement} />
              ) : value === 'contacts' ? (
                <ContactsEditor saved={data.contacts} onUnsaved={onContacts} />
              ) : value === 'versions' ? (
                <VersionsEditor saved={data.versions} onUnsaved={onVersions} />
              ) : (
                <TextEditor kind={value} saved={data[value]} onUnsaved={onUnsaved} />
              )}
            </section>
          ))
        : null}
    </>
  );
}

function ImageCard({
  slot,
  url,
  refetch,
}: {
  slot: SiteImageSlot;
  url: string | null;
  refetch: () => unknown;
}) {
  const toast = useToast();
  const { uploadImage, resetImage } = useSiteContentActions();
  const [resetting, setResetting] = useState(false);
  const words = t.images[slot];
  const look = useCallback(() => void refetch(), [refetch]);
  return (
    <div className="admin-card">
      <h2 className="admin-card__title">{words.title}</h2>
      <p className="admin-hint">{words.text}</p>
      <CoverCard
        coverUrl={url}
        alt={words.title}
        portrait={slot === 'front'}
        labels={{
          hint: words.hint,
          none: words.none,
          choose: t.images.choose,
          uploaded: t.images.uploaded,
        }}
        upload={(file) => uploadImage.mutateAsync({ slot, file })}
        refetch={look}
      />
      {url ? (
        <span>
          <Button variant="secondary" onClick={() => setResetting(true)}>
            {t.images.reset}
          </Button>
        </span>
      ) : null}
      <ConfirmDialog
        open={resetting}
        title={t.images.resetTitle}
        text={words.resetText}
        confirmLabel={t.images.reset}
        tone="destructive"
        onClose={() => setResetting(false)}
        onConfirm={async () => {
          await resetImage.mutateAsync(slot);
          toast.show(t.images.resetDone, { tone: 'success' });
        }}
      />
    </div>
  );
}

interface Row extends SiteSection {
  id: string;
  /** Added just now: shown open. */
  isNew?: boolean;
}

const toRows = (sections: SiteSection[]): Row[] =>
  sections.map((section) => ({ ...section, id: crypto.randomUUID() }));
const toSections = (rows: SiteSection[]): SiteSection[] =>
  rows.map(({ title, text, hideInApp }) => ({ title: title.trim(), text: text.trim(), hideInApp }));

function TextEditor({
  kind,
  saved,
  onUnsaved,
}: {
  kind: SiteTextKind;
  saved: SiteText | null;
  onUnsaved: (kind: SiteTextKind, value: boolean) => void;
}) {
  const w = t.text;
  const toast = useToast();
  const { saveText, resetText } = useSiteContentActions();
  const [rows, setRows] = useState(() => toRows(saved?.sections ?? DEFAULTS[kind]));
  const [error, setError] = useState<string>();
  const [resetting, setResetting] = useState(false);
  const sections = toSections(rows);
  const unsaved =
    JSON.stringify(sections) !== JSON.stringify(toSections(saved?.sections ?? DEFAULTS[kind]));

  useEffect(() => onUnsaved(kind, unsaved), [kind, unsaved, onUnsaved]);

  const change = (id: string, patch: Partial<SiteSection>) =>
    setRows((all) => all.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  const move = (index: number, by: -1 | 1) =>
    setRows((all) => {
      const next = [...all];
      const [row] = next.splice(index, 1);
      next.splice(index + by, 0, row!);
      return next;
    });

  async function save() {
    setError(undefined);
    if (sections.some((s) => s.title === '' && s.text === '')) {
      setError(w.emptySection);
      return;
    }
    try {
      await saveText.mutateAsync({ kind, sections });
      toast.show(mn.common.saved, { tone: 'success' });
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <>
      <p className="admin-hint">{w.intro[kind]}</p>
      <p className="admin-hint">{w.hideInAppHint}</p>
      {rows.map((row, index) => (
        <details key={row.id} className="admin-card admin-settings__section" open={row.isNew}>
          <summary>
            {row.title || w.untitled}
            {row.hideInApp ? <Badge tone="neutral">{w.hiddenBadge}</Badge> : null}
          </summary>
          <div className="admin-settings__fields">
            <Input
              label={w.heading}
              value={row.title}
              maxLength={200}
              onChange={(event) => change(row.id, { title: event.target.value })}
            />
            <Textarea
              label={w.body}
              hint={w.bodyHint}
              value={row.text}
              rows={10}
              maxLength={10_000}
              onChange={(event) => change(row.id, { text: event.target.value })}
            />
            <label className="admin-check">
              <input
                type="checkbox"
                checked={row.hideInApp}
                onChange={(event) => change(row.id, { hideInApp: event.target.checked })}
              />
              <span>{w.hideInApp}</span>
            </label>
            <span className="admin-row-actions">
              <Button variant="secondary" disabled={index === 0} onClick={() => move(index, -1)}>
                {w.up}
              </Button>
              <Button
                variant="secondary"
                disabled={index === rows.length - 1}
                onClick={() => move(index, 1)}
              >
                {w.down}
              </Button>
              <Button
                variant="secondary"
                disabled={rows.length === 1}
                onClick={() => setRows((all) => all.filter((r) => r.id !== row.id))}
              >
                {mn.common.delete}
              </Button>
            </span>
          </div>
        </details>
      ))}
      <span>
        <Button
          variant="secondary"
          disabled={rows.length >= 40}
          onClick={() =>
            setRows((all) => [
              ...all,
              { id: crypto.randomUUID(), title: '', text: '', hideInApp: false, isNew: true },
            ])
          }
        >
          {w.add}
        </Button>
      </span>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div className="admin-settings__bar">
        <Button onClick={() => void save()} loading={saveText.isPending} disabled={!unsaved}>
          {mn.common.save}
        </Button>
        {saved ? (
          <Button variant="secondary" onClick={() => setResetting(true)}>
            {w.reset}
          </Button>
        ) : null}
        <span className="admin-hint" aria-live="polite">
          {unsaved
            ? w.unsaved
            : saved
              ? w.savedAt(formatDateTime(saved.updatedAt))
              : w.usingDefault}
        </span>
      </div>
      <ConfirmDialog
        open={resetting}
        title={w.resetTitle}
        text={w.resetText}
        confirmLabel={w.reset}
        tone="destructive"
        onClose={() => setResetting(false)}
        onConfirm={async () => {
          await resetText.mutateAsync(kind);
          setRows(toRows(DEFAULTS[kind]));
          setError(undefined);
          toast.show(w.resetDone, { tone: 'success' });
        }}
      />
    </>
  );
}
