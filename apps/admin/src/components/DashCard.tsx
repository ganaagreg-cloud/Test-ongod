import { Children, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { IconName } from '@ongod/tokens';
import { Icon } from '@ongod/ui-web';
import { mn } from '../i18n/mn';

// ADR-0123: the dashboard's card, row and empty state, shared by the overview and the costs.

export function Empty({
  icon,
  text,
  tone,
  action,
}: {
  icon: IconName;
  text: string;
  tone?: 'success';
  action?: [to: string, label: string];
}) {
  return (
    <div className="admin-dash-empty">
      <span className={`admin-dash-empty__icon${tone ? ` admin-dash-empty__icon--${tone}` : ''}`}>
        <Icon name={icon} />
      </span>
      <p>{text}</p>
      {action ? (
        <Link to={action[0]} className="admin-dash-empty__action">
          {action[1]}
          <Icon name="chevronRight" size="small" />
        </Link>
      ) : null}
    </div>
  );
}

export function Card({
  icon,
  title,
  subtitle,
  to,
  empty,
  children,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string | undefined;
  to?: string;
  empty?: ReactNode;
  children: ReactNode;
}) {
  const hasItems = Children.toArray(children).length > 0;
  return (
    <section className="admin-card admin-dash-card" aria-label={title}>
      <header className="admin-dash-card__head">
        {icon ? (
          <span className="admin-dash-card__icon">
            <Icon name={icon} size="small" />
          </span>
        ) : null}
        <span className="admin-dash-card__titles">
          <h3 className="admin-card__title">{title}</h3>
          {subtitle ? <span className="admin-dash-card__subtitle">{subtitle}</span> : null}
        </span>
        {to ? (
          <Link to={to} className="admin-dash-card__all">
            {mn.dashboard.all}
            <Icon name="chevronRight" size="small" />
          </Link>
        ) : null}
      </header>
      {empty !== undefined ? (
        hasItems ? (
          <ul className="admin-dash-list">{children}</ul>
        ) : (
          empty
        )
      ) : (
        children
      )}
    </section>
  );
}

export function Row({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link to={to} className="admin-dash-row">
        {children}
      </Link>
    </li>
  );
}
