import { mn } from '../i18n/mn';

const APP_STORE_URL = 'https://apps.apple.com/mn/app/id6833445206';

/** App Store link, and Google Play as "Удахгүй". TODO(owner): link it once the Android app is live. */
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
      <li className="portal-store">
        {label(mn.stores.android)}
        <span className="portal-store__soon">{mn.stores.soon}</span>
      </li>
    </ul>
  );
}
