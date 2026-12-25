import { openStore } from '../../config/openStore';
import { useAppConfig } from '../../config/useAppConfig';
import { mn } from '../../i18n/mn';
import { Button } from '../../ui';
import { NoticeCard } from './NoticeCard';

/** A newer version is in the store (ADR-0132). Closing it hides it until the next version. */
export function UpdateCard() {
  const { newerVersion } = useAppConfig();
  if (!newerVersion) return null;
  return (
    <NoticeCard
      id={newerVersion}
      storageKey="ongod.updateClosed"
      title={mn.update.cardTitle}
      text={mn.update.cardText}
      closeLabel={mn.update.cardClose}
      action={<Button label={mn.update.cardAction} onPress={openStore} />}
    />
  );
}
