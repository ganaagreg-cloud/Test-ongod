import { storeLinks } from '@ongod/shared';
import { mn } from '../i18n/mn';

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
        <a className="portal-store" href={storeLinks.ios}>
          {label(mn.stores.ios)}
        </a>
      </li>
      <li>
        <a className="portal-store" href={storeLinks.android}>
          {label(mn.stores.android)}
        </a>
      </li>
    </ul>
  );
}
