import { Link } from 'react-router-dom';

export function PiedDePage() {
  return (
    <footer className="pied">
      <span translate="no">Abécédétour</span>
      {import.meta.env.VITE_PAGES_COMMUNES && <a href="/communes">Communes de A à Z</a>}
      <Link viewTransition to="/comment-ca-marche">Comment ça marche</Link>
      <Link viewTransition to="/mentions">Mentions et sources</Link>
      <Link viewTransition to="/confidentialite">Confidentialité et aide</Link>
    </footer>
  );
}
