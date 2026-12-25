import { Link } from 'react-router-dom';
import { BadgeAppStore } from './BadgeAppStore';

export function PiedDePage() {
  return (
    <>
    <BadgeAppStore />
    <footer className="pied">
      <span translate="no">ABCDétour</span>
      {import.meta.env.VITE_PAGES_COMMUNES && <a href="/communes">Communes de A à Z</a>}
      <Link viewTransition to="/comment-ca-marche">Comment ça marche</Link>
      <Link viewTransition to="/mentions">Mentions et sources</Link>
      <Link viewTransition to="/confidentialite">Confidentialité et aide</Link>
    </footer>
    </>
  );
}
