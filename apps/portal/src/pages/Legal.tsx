import { useNavigate } from 'react-router';
import { parseSiteText } from '@ongod/shared';
import { defaultTerms, defaultTermsUpdated } from '@ongod/shared/default-terms';
import { Icon, Skeleton } from '@ongod/ui-web';
import { getSiteContent } from '../api/endpoints';
import { SiteParagraphs } from '../components/SiteParagraphs';
import { mn } from '../i18n/mn';
import { formatDate } from '../lib/format';
import { useAsync } from '../lib/useAsync';
import { usePage } from '../lib/usePage';

interface Document {
  metaTitle: string;
  metaDescription: string;
  title: string;
  updated: string;
  sections: ReadonlyArray<{
    title: string;
    /** Paragraphs; an array inside is a bulleted list. */
    body: ReadonlyArray<string | readonly string[]>;
    payment?: boolean;
  }>;
}

/**
 * `app` = the copy the mobile apps open (/app/terms, /app/privacy): sections about paying are
 * left out and, with the bare AppLayout, nothing leads to the price page (ADR-0053).
 */
function LegalPage({ doc, app = false }: { doc: Document; app?: boolean }) {
  usePage({ title: doc.metaTitle, description: doc.metaDescription, noindex: app });
  return (
    <div className="portal-page portal-narrow portal-legal">
      {app ? null : <BackButton />}
      <h1>{doc.title}</h1>
      <p className="portal-muted">{doc.updated}</p>
      {doc.sections
        .filter((section) => !(app && section.payment))
        .map((section, index) => (
          <section key={index}>
            {section.title ? <h2>{section.title}</h2> : null}
            <SiteParagraphs body={section.body} />
          </section>
        ))}
    </div>
  );
}

/**
 * "Буцах" on the public legal pages: back to where the reader came from, or to the start page
 * when the page was opened directly. A button, not a link, and not on the app copies: those open
 * inside the app's own browser sheet, which has its close button (ADR-0053, ADR-0093).
 */
function BackButton() {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className="portal-back"
      onClick={() => (window.history.length > 1 ? void navigate(-1) : void navigate('/'))}
    >
      <Icon name="chevronLeft" size="small" />
      {mn.common.back}
    </button>
  );
}

export function Privacy() {
  return <LegalPage doc={mn.legal.privacy} />;
}

/** The admin's terms (ADR-0129), or the built-in ones when there are none or the API is away. */
function TermsPage({ app = false }: { app?: boolean }) {
  const content = useAsync((signal) => getSiteContent(signal));
  if (!content.data && !content.error) {
    return (
      <div className="portal-page portal-narrow portal-legal" aria-busy="true">
        <h1>{mn.legal.terms.title}</h1>
        <Skeleton width="60%" />
      </div>
    );
  }
  const saved = content.data?.terms;
  const doc: Document = {
    ...mn.legal.terms,
    updated: mn.legal.terms.updated(saved ? formatDate(saved.updatedAt) : defaultTermsUpdated),
    sections: (saved?.sections ?? defaultTerms).map((section) => ({
      title: section.title,
      body: parseSiteText(section.text),
      payment: section.hideInApp,
    })),
  };
  return <LegalPage doc={doc} app={app} />;
}

export function Terms() {
  return <TermsPage />;
}

export function AppPrivacy() {
  return <LegalPage doc={mn.legal.privacy} app />;
}

export function AppTerms() {
  return <TermsPage app />;
}
