import { Link } from 'react-router';
import { parseSiteText } from '@ongod/shared';
import { Skeleton } from '@ongod/ui-web';
import { getAppConfig, getSiteContent } from '../api/endpoints';
import { ContactLinks, hasContacts } from '../components/ContactLinks';
import { SiteParagraphs } from '../components/SiteParagraphs';
import { mn } from '../i18n/mn';
import { useAsync } from '../lib/useAsync';
import { usePage } from '../lib/usePage';

/**
 * The public support page: the "Support URL" the App Store and Google Play ask for. The contact
 * e-mail comes from the server setting SUPPORT_EMAIL, with the published address as the fallback.
 * A help text saved in the admin (ADR-0129) replaces the built-in words; the address stays.
 */
export default function Support() {
  usePage({ title: mn.support.metaTitle, description: mn.support.metaDescription });
  const config = useAsync((signal) => getAppConfig(signal));
  const content = useAsync((signal) => getSiteContent(signal));
  const help = content.data?.help;
  const contacts = content.data?.contacts;
  const email = config.data?.supportEmail ?? mn.support.email;
  return (
    <div className="portal-page portal-narrow portal-legal">
      <h1>{mn.support.title}</h1>
      {!content.data && !content.error ? (
        <Skeleton width="60%" />
      ) : help ? (
        <>
          {help.sections.map((section, index) => (
            <section key={index}>
              {section.title ? <h2>{section.title}</h2> : null}
              <SiteParagraphs body={parseSiteText(section.text)} />
            </section>
          ))}
          <p>
            <a href={`mailto:${email}`}>{email}</a>
          </p>
        </>
      ) : (
        <>
          <p>
            {mn.support.intro}
            <a href={`mailto:${email}`}>{email}</a>
            {mn.support.introAfter}
          </p>
          <section>
            <h2>{mn.support.tipsTitle}</h2>
            <ul>
              {mn.support.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>
        </>
      )}
      {contacts && hasContacts(contacts) ? (
        <section>
          <h2>{mn.contacts.title}</h2>
          <p className="portal-contacts">
            <ContactLinks contacts={contacts} />
          </p>
        </section>
      ) : null}
      <p className="portal-muted">
        {mn.support.deleteBefore}
        <Link to="/delete-account">{mn.support.deleteLink}</Link>
        {mn.support.deleteAfter}
      </p>
    </div>
  );
}
