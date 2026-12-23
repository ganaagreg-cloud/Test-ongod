import { useQuery } from '@tanstack/react-query';
import type { RenewalDto, RenewalKind } from '@ongod/shared';
import { Badge, Button, EmptyState, Input, Skeleton, Textarea, useToast } from '@ongod/ui-web';
import { useState, type FormEvent } from 'react';
import { renewalsQuery, useRenewalActions } from '../api/queries';
import { LoadError, PageHeader, SelectField } from '../components/bits';
import { ConfirmDialog, errorText, Modal } from '../components/Modal';
import { formatDate, formatRenewalCost, todayUlaanbaatar, toUlaanbaatarIso } from '../lib/format';
import { mn } from '../i18n/mn';

const t = mn.renewals;
const KINDS: RenewalKind[] = ['SERVER', 'DOMAIN', 'SERVICE', 'OTHER'];
const CURRENCIES = ['MNT', 'USD'] as const;
type Currency = (typeof CURRENCIES)[number];
const PERIODS = ['1', '3', '6', '12', '24', 'none'] as const;

export function RenewalStateBadge({ renewal }: { renewal: RenewalDto }) {
  if (renewal.state === 'overdue') return <Badge tone="danger">{t.states.overdue}</Badge>;
  if (renewal.autoPay && renewal.state === 'soon') {
    return <Badge tone="warning">{t.states.autoSoon(renewal.daysLeft)}</Badge>;
  }
  if (renewal.state === 'soon') {
    return <Badge tone="warning">{t.states.soon(renewal.daysLeft)}</Badge>;
  }
  return <Badge tone="neutral">{t.states.ok(renewal.daysLeft)}</Badge>;
}

/**
 * ADR-0120: what the owner pays again on a date (VPS, domain, ...). Typed in by hand; the
 * dashboard warns inside each row's reminder window. "Paid" moves the date one period on.
 */
export function RenewalsPage() {
  const toast = useToast();
  const list = useQuery(renewalsQuery());
  const { renewed, remove } = useRenewalActions();
  const [editing, setEditing] = useState<RenewalDto | 'new'>();
  const [deleting, setDeleting] = useState<RenewalDto>();
  const renewals = list.data?.renewals ?? [];

  async function markRenewed(r: RenewalDto) {
    try {
      const { renewal } = await renewed.mutateAsync({ id: r.id, expectDueAt: r.dueAt });
      toast.show(t.renewedDone(formatDate(renewal.dueAt)), { tone: 'success' });
    } catch (err) {
      toast.show(errorText(err), { tone: 'danger' });
    }
  }

  return (
    <>
      <PageHeader title={t.title}>
        <Button onClick={() => setEditing('new')}>{t.new}</Button>
      </PageHeader>
      <p className="admin-hint">{t.intro}</p>
      {list.error ? <LoadError error={list.error} onRetry={() => void list.refetch()} /> : null}
      {list.isPending ? <Skeleton width="70%" /> : null}
      {list.data && renewals.length === 0 ? (
        <EmptyState
          title={t.empty}
          action={<Button onClick={() => setEditing('new')}>{t.new}</Button>}
        />
      ) : null}
      {renewals.length > 0 ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <caption className="ui-visually-hidden">{t.title}</caption>
            <thead>
              <tr>
                <th scope="col">{t.columns.name}</th>
                <th scope="col">{t.columns.cost}</th>
                <th scope="col">{t.columns.due}</th>
                <th scope="col">{t.columns.state}</th>
                <th scope="col">{t.columns.actions}</th>
              </tr>
            </thead>
            <tbody>
              {renewals.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.name}</strong>
                    <br />
                    <small className="admin-hint">
                      {t.kinds[r.kind]} ·{' '}
                      {t.periods[r.periodMonths ? String(r.periodMonths) : 'none'] ??
                        `${r.periodMonths}`}
                      {r.autoPay ? ` · ${t.autoPayShort}` : ''}
                    </small>
                  </td>
                  <td>{formatRenewalCost(r) ?? mn.common.none}</td>
                  <td>{formatDate(r.dueAt)}</td>
                  <td>
                    <RenewalStateBadge renewal={r} />
                  </td>
                  <td>
                    <span className="admin-row-actions">
                      {r.periodMonths && !r.autoPay ? (
                        <Button
                          variant="secondary"
                          onClick={() => void markRenewed(r)}
                          disabled={renewed.isPending}
                        >
                          {t.renewed}
                        </Button>
                      ) : null}
                      <Button variant="secondary" onClick={() => setEditing(r)}>
                        {mn.common.edit}
                      </Button>
                      <Button variant="secondary" onClick={() => setDeleting(r)}>
                        {mn.common.delete}
                      </Button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <Modal
        open={editing !== undefined}
        title={editing === 'new' ? t.formCreate : t.formEdit}
        onClose={() => setEditing(undefined)}
      >
        {editing ? (
          <RenewalFields
            key={editing === 'new' ? 'new' : editing.id}
            editing={editing}
            onClose={() => setEditing(undefined)}
          />
        ) : null}
      </Modal>
      <ConfirmDialog
        open={deleting !== undefined}
        title={t.deleteTitle}
        text={deleting ? t.deleteText(deleting.name) : undefined}
        confirmLabel={mn.common.delete}
        tone="destructive"
        onClose={() => setDeleting(undefined)}
        onConfirm={async () => {
          if (!deleting) return;
          await remove.mutateAsync(deleting.id);
          toast.show(t.deleted, { tone: 'success' });
        }}
      />
    </>
  );
}

/** True when `day` (YYYY-MM-DD) is more than one period after today, Ulaanbaatar. */
function isPastOnePeriod(day: string, months: number): boolean {
  const today = todayUlaanbaatar();
  const [y, m, d] = today.split('-').map(Number) as [number, number, number];
  const limit = new Date(Date.UTC(y, m - 1 + months, d)).toISOString().slice(0, 10);
  return day > limit;
}

function RenewalFields({ editing, onClose }: { editing: RenewalDto | 'new'; onClose: () => void }) {
  const toast = useToast();
  const { create, update } = useRenewalActions();
  const existing = editing === 'new' ? undefined : editing;
  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<RenewalKind>(existing?.kind ?? 'SERVER');
  const [currency, setCurrency] = useState<Currency>(
    existing && existing.costUsdCents !== null ? 'USD' : 'MNT',
  );
  const [cost, setCost] = useState(
    existing && existing.costUsdCents !== null
      ? String(existing.costUsdCents / 100)
      : (existing?.costMnt?.toString() ?? ''),
  );
  const [period, setPeriod] = useState(
    existing ? (existing.periodMonths ? String(existing.periodMonths) : 'none') : '12',
  );
  const [due, setDue] = useState(
    existing ? toUlaanbaatarIso(new Date(existing.dueAt)).slice(0, 10) : todayUlaanbaatar(),
  );
  const [autoPay, setAutoPay] = useState(existing?.autoPay ?? false);
  const [remind, setRemind] = useState(String(existing?.remindDaysBefore ?? 14));
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState<string>();
  const pending = create.isPending || update.isPending;

  const periodOptions: Array<{ value: string; label: string }> = PERIODS.map((value) => ({
    value,
    label: t.periods[value] ?? value,
  }));
  if (!periodOptions.some((o) => o.value === period)) {
    periodOptions.push({ value: period, label: `${period}` });
  }

  // A monthly bill dated a year ahead is almost always a typo or an extra "paid" click (ADR-0122).
  const tooFar = period !== 'none' && due !== '' && isPastOnePeriod(due, Number(period));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    const typed = cost.trim() === '' ? null : Number(cost.replaceAll(',', ''));
    const amount = typed !== null && Number.isFinite(typed) ? typed : null;
    const body = {
      name: name.trim(),
      kind,
      costMnt: amount !== null && currency === 'MNT' ? Math.round(amount) : null,
      costUsdCents: amount !== null && currency === 'USD' ? Math.round(amount * 100) : null,
      periodMonths: period === 'none' ? null : Number(period),
      dueAt: due,
      autoPay: period !== 'none' && autoPay,
      remindDaysBefore: Math.max(0, Math.round(Number(remind) || 0)),
      note: note.trim() === '' ? null : note.trim(),
    };
    try {
      if (existing) await update.mutateAsync({ id: existing.id, ...body });
      else await create.mutateAsync(body);
      toast.show(existing ? mn.common.saved : t.created, { tone: 'success' });
      onClose();
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <form className="admin-modal__body" onSubmit={(event) => void submit(event)} noValidate>
      <Input
        label={t.name}
        placeholder={t.namePlaceholder}
        value={name}
        maxLength={120}
        onChange={(event) => setName(event.target.value)}
        required
        autoFocus
        {...(error ? { error } : {})}
      />
      <SelectField
        label={t.kind}
        value={kind}
        onChange={(value) => setKind(value as RenewalKind)}
        options={KINDS.map((value) => ({ value, label: t.kinds[value] }))}
      />
      <SelectField
        label={t.currency}
        value={currency}
        onChange={(value) => setCurrency(value as Currency)}
        options={CURRENCIES.map((value) => ({ value, label: t.currencies[value] }))}
      />
      <Input
        label={t.cost[currency]}
        inputMode={currency === 'USD' ? 'decimal' : 'numeric'}
        value={cost}
        onChange={(event) => setCost(event.target.value)}
      />
      <SelectField label={t.period} value={period} onChange={setPeriod} options={periodOptions} />
      {period !== 'none' ? (
        <div>
          <label className="admin-check">
            <input
              type="checkbox"
              checked={autoPay}
              onChange={(event) => setAutoPay(event.target.checked)}
            />
            <span>{t.autoPay}</span>
          </label>
          <p className="admin-hint">{t.autoPayHint}</p>
        </div>
      ) : null}
      <Input
        label={autoPay && period !== 'none' ? t.dueAuto : t.due}
        type="date"
        value={due}
        onChange={(event) => setDue(event.target.value)}
        required
        {...(tooFar ? { hint: t.dueTooFar(t.periods[period] ?? period) } : {})}
      />
      <Input
        label={t.remind}
        type="number"
        min={0}
        max={365}
        value={remind}
        onChange={(event) => setRemind(event.target.value)}
      />
      <Textarea
        label={t.note}
        value={note}
        maxLength={500}
        onChange={(event) => setNote(event.target.value)}
      />
      <div className="admin-modal__actions">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          {mn.common.cancel}
        </Button>
        <Button type="submit" loading={pending} disabled={name.trim() === '' || due === ''}>
          {mn.common.save}
        </Button>
      </div>
    </form>
  );
}
