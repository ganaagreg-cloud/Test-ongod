import { announcementIsOn } from '@ongod/shared';
import { useSiteContent } from '../../data/siteContent';
import { mn } from '../../i18n/mn';
import { NoticeCard } from './NoticeCard';

/** The admin's announcement (ADR-0130), at the top of Нүүр until it ends or is closed. */
export function AnnouncementCard() {
  const announcement = useSiteContent().data?.announcement;
  if (!announcement || !announcementIsOn(announcement, new Date())) return null;
  return (
    <NoticeCard
      id={announcement.id}
      storageKey="ongod.announcementClosed"
      title={announcement.title}
      text={announcement.text}
      closeLabel={mn.home.closeAnnouncement}
    />
  );
}
