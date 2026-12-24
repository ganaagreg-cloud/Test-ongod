import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { MountainLine } from '@ongod/ui-web';
import { getSiteContent } from '../api/endpoints';
import { ContactLinks, hasContacts } from '../components/ContactLinks';
import { StoreBadges } from '../components/StoreBadges';
import portrait from '../assets/portrait.webp';
import { useAuth } from '../auth/AuthContext';
import { mn } from '../i18n/mn';
import { useAsync } from '../lib/useAsync';

/**
 * Header (with the mountain-line motif), main landmark and footer around every page.
 */
export function Layout() {
  const { status, user, logout } = useAuth();
  const { pathname, state } = useLocation();
  // The way to pay (/buy, its login, QPay, the result) has no menu (ADR-0114).
  const simple =
    ['/buy', '/pay', '/status'].includes(pathname) ||
    (pathname === '/login' && (state as { from?: string } | null)?.from === '/buy');
  // Signing in and choosing a plan sit beside the painting (ADR-0115); the account pages show
  // their form in a card (ADR-0117).
  const auth = ['/login', '/register', '/forgot', '/reset', '/verify'].includes(pathname);
  const art = auth || ['/buy', '/plans'].includes(pathname);
  const landing = pathname === '/';
  // The header turns solid once the page is scrolled (ADR-0117).
  const [scrolled, setScrolled] = useState(false);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  const contacts = useAsync((signal) => getSiteContent(signal)).data?.contacts;

  // Screen-reader and keyboard users land at the top of the new page after a route change.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    main.current?.focus({ preventScroll: false });
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="portal-shell">
      <a className="ui-skip-link" href="#main">
        {mn.nav.skip}
      </a>
      <header
        className={[
          'portal-header',
          landing ? 'portal-header--over' : '',
          scrolled ? 'is-scrolled' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div className="portal-header__inner">
          <Link to="/" className="portal-brand" aria-label={mn.appName}>
            <MountainLine className="portal-brand__motif" />
            <span className="portal-brand__name">{mn.appName}</span>
          </Link>
          {simple ? null : (
            <nav className="portal-nav" aria-label={mn.nav.label}>
              <NavLink to="/plans" className="portal-nav__plans">
                {mn.nav.plans}
              </NavLink>
              {status === 'authenticated' && user ? (
                <>
                  <NavLink to="/account">{mn.nav.account}</NavLink>
                  <button
                    type="button"
                    className="portal-nav__button"
                    onClick={() => void logout()}
                  >
                    {mn.nav.logout}
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login">{mn.nav.login}</NavLink>
                  <NavLink to="/register" className="portal-nav__cta">
                    {mn.nav.register}
                  </NavLink>
                </>
              )}
            </nav>
          )}
        </div>
      </header>

      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className={['portal-main', art ? 'portal-main--art' : '', auth ? 'portal-main--auth' : '']
          .filter(Boolean)
          .join(' ')}
      >
        {art ? (
          <img className="portal-art" src={portrait} alt="" width={1080} height={1528} />
        ) : null}
        <Outlet />
      </main>

      <footer className="portal-footer">
        {simple ? null : (
          <div className="portal-footer__grid">
            <div className="portal-footer__about">
              <Link to="/" className="portal-brand" aria-label={mn.appName}>
                <MountainLine className="portal-brand__motif" />
                <span className="portal-brand__name">{mn.appName}</span>
              </Link>
              <p>{mn.footer.tagline}</p>
              <StoreBadges />
            </div>
            <nav aria-label={mn.footer.siteTitle}>
              <h2>{mn.footer.siteTitle}</h2>
              <Link to="/plans">{mn.nav.plans}</Link>
              <Link to="/login">{mn.nav.login}</Link>
              <Link to="/register">{mn.nav.register}</Link>
              <Link to="/gift">{mn.gift.giveLink}</Link>
            </nav>
            <nav aria-label={mn.footer.helpTitle}>
              <h2>{mn.footer.helpTitle}</h2>
              <Link to="/support">{mn.footer.support}</Link>
              <Link to="/privacy">{mn.footer.privacy}</Link>
              <Link to="/terms">{mn.footer.terms}</Link>
              <Link to="/delete-account">{mn.footer.deleteAccount}</Link>
            </nav>
            {contacts && hasContacts(contacts) ? (
              <nav aria-label={mn.contacts.title}>
                <h2>{mn.contacts.title}</h2>
                <ContactLinks contacts={contacts} />
              </nav>
            ) : null}
          </div>
        )}
        <div className="portal-footer__inner">
          <span>{mn.footer.rights}</span>
          {simple ? (
            <nav aria-label={mn.footer.helpTitle}>
              <Link to="/privacy">{mn.footer.privacy}</Link>
              <Link to="/terms">{mn.footer.terms}</Link>
              <Link to="/support">{mn.footer.support}</Link>
              <Link to="/delete-account">{mn.footer.deleteAccount}</Link>
            </nav>
          ) : (
            <span>{mn.footer.payNote}</span>
          )}
        </div>
      </footer>
    </div>
  );
}
