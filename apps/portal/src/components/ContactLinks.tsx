import type { SiteContentResponse } from '@ongod/shared';
import { mn } from '../i18n/mn';

type Contacts = SiteContentResponse['contacts'];

export const hasContacts = (c: Contacts) => Boolean(c.phone ?? c.facebook ?? c.instagram);

/** The phone, Facebook and Instagram links the admin set (ADR-0130). */
export function ContactLinks({ contacts }: { contacts: Contacts }) {
  const { phone, facebook, instagram } = contacts;
  return (
    <>
      {phone ? <a href={`tel:${phone.replace(/[ -]/g, '')}`}>{phone}</a> : null}
      {facebook ? (
        <a href={facebook} target="_blank" rel="noreferrer">
          {mn.contacts.facebook}
        </a>
      ) : null}
      {instagram ? (
        <a href={instagram} target="_blank" rel="noreferrer">
          {mn.contacts.instagram}
        </a>
      ) : null}
    </>
  );
}
