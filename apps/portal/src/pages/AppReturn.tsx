import { useSearchParams } from 'react-router';
import { mn } from '../i18n/mn';
import { usePage } from '../lib/usePage';

/**
 * Where Wire sends a member whose payment was started in the mobile app (ADR-0113): one button back
 * to the screen they came from. No login and no payment data here; the app asks the API itself.
 */
export default function AppReturn() {
  const [params] = useSearchParams();
  const canceled = params.get('canceled') === '1';
  const title = canceled ? mn.appReturn.canceledTitle : mn.appReturn.title;
  usePage({ title, noindex: true });
  return (
    <div className="portal-page portal-narrow">
      <h1>{title}</h1>
      <p className="portal-lead">{canceled ? mn.appReturn.canceledText : mn.appReturn.text}</p>
      <a
        className="portal-linkbutton portal-linkbutton--full"
        href={params.get('to') === 'gift' ? 'zuvuutavuu://gift' : 'zuvuutavuu://pay'}
      >
        {mn.appReturn.open}
      </a>
    </div>
  );
}
