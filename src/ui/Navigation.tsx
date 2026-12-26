import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDefi } from '../domaine/defi';
import './navigation.css';

/** Le routeur numérote les écrans ouverts : au-delà du premier, « retour » peut ramener au précédent sans quitter le site. */
const aUnPrecedent = () => ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0;

/** Haut de chaque écran, sauf l'accueil : retour à gauche, en miroir du menu, et la marque au centre. */
export function Navigation() {
  const { pathname } = useLocation();
  const commence = useDefi((d) => Object.keys(d.lettres).length > 0);
  const aller = useNavigate();
  if (pathname === '/') return null;

  const tirage = pathname === '/tirage';
  const fiche = pathname.startsWith('/fiche/');
  // Arrivée directe sur l'écran : pas de précédent, on remonte d'un cran.
  const parent = fiche || (tirage && commence) ? '/alphabet' : '/';

  return (
    <nav className="navigation" aria-label="Navigation">
      <button type="button" className="rond navigation__retour" aria-label="Retour" onClick={() => (aUnPrecedent() ? aller(-1) : aller(parent, { viewTransition: true }))}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14.5 5.5 8 12l6.5 6.5" />
        </svg>
      </button>
      {!tirage && !fiche && <Link viewTransition to="/" className="marque navigation__marque" aria-label="ABCDétour, accueil" translate="no">ABC<b>Détour</b></Link>}
    </nav>
  );
}
