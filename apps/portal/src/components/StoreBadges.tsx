import { mn } from '../i18n/mn';

const APP_STORE_URL = 'https://apps.apple.com/mn/app/id6833445206';
const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=mn.zuvuutavuu.app';

/** The two store links. */
export function StoreBadges() {
  const label = (s: { platform: string; store: string }) => (
    <span>
      <small>{s.platform}</small>
      <b>{s.store}</b>
    </span>
  );
  return (
    <ul className="portal-stores">
      <li>
        <a className="portal-store" href={APP_STORE_URL}>
          {label(mn.stores.ios)}
        </a>
      </li>
      <li>
        <a className="portal-store" href={GOOGLE_PLAY_URL}>
          {label(mn.stores.android)}
        </a>
      </li>
    </ul>
  );
}
