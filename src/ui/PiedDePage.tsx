import { Link } from 'react-router-dom';

export function PiedDePage() {
  return (
    <footer className="pied">
      <span translate="no">Abécédétour</span>
      <Link viewTransition to="/mentions">Mentions et sources</Link>
    </footer>
  );
}
