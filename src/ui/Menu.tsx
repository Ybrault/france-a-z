import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LigneRappel } from '../appli/LigneRappel';
import { enAppli } from '../appli/natif';
import { useDefi } from '../domaine/defi';
import './navigation.css';
import './menu.css';

type Theme = 'clair' | 'sombre';
const COULEUR_BARRE: Record<Theme, string> = { clair: '#fff9ee', sombre: '#0f1532' };

/** Le thème initial est posé par `public/theme.js` (choix mémorisé, sinon réglage du système). */
function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme === 'sombre' ? 'sombre' : 'clair'));
  function basculer() {
    const suivant: Theme = theme === 'sombre' ? 'clair' : 'sombre';
    document.documentElement.dataset.theme = suivant;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COULEUR_BARRE[suivant]);
    try {
      localStorage.setItem('faz.theme', suivant);
    } catch {
      // Stockage indisponible : le choix vaut pour cette visite.
    }
    setTheme(suivant);
  }
  return [theme, basculer];
}

/** Menu de tous les écrans : réglages (départ, rappel, mode sombre) puis accès aux écrans. */
export function Menu() {
  const [ouvert, setOuvert] = useState(false);
  const [theme, basculer] = useTheme();
  const depart = useDefi((d) => d.depart);
  const commence = useDefi((d) => Object.keys(d.lettres).length > 0);
  const oublierDepart = useDefi((d) => d.oublierDepart);
  const aller = useNavigate();
  const { pathname } = useLocation();
  const id = useId();
  const cadre = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: Event) => {
      if (!cadre.current?.contains(e.target as Node)) setOuvert(false);
    };
    const echap = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOuvert(false);
      bouton.current?.focus();
    };
    // Tabulation qui sort du menu. Pas `focusin` : un écran qui finit de charger prend le focus, et refermerait le menu.
    const tabulation = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && !cadre.current?.contains(document.activeElement)) setOuvert(false);
    };
    document.addEventListener('pointerdown', dehors);
    document.addEventListener('keyup', tabulation);
    document.addEventListener('keydown', echap);
    return () => {
      document.removeEventListener('pointerdown', dehors);
      document.removeEventListener('keyup', tabulation);
      document.removeEventListener('keydown', echap);
    };
  }, [ouvert]);

  return (
    <div className="menu" ref={cadre}>
      <button type="button" className="rond menu__bouton" ref={bouton} aria-label="Menu" aria-expanded={ouvert} aria-controls={id} onClick={() => setOuvert(!ouvert)}>
        <span className="menu__traits" aria-hidden="true"><i /><i /><i /></span>
      </button>
      <div id={id} className="menu__panneau" data-ouvert={ouvert || undefined}>
        <div className="menu__depart">
          <p className="menu__etiquette">Point de départ</p>
          <p className="menu__lieu">{depart ? depart.libelle : 'Pas encore choisi'}</p>
          <div className="menu__actions">
            <Link viewTransition to="/depart" state={{ depuis: pathname }} className="menu__action" onClick={() => setOuvert(false)}>{depart ? 'Changer' : 'Choisir'}</Link>
            {depart && (
              <button type="button" className="menu__action" onClick={() => { setOuvert(false); oublierDepart(); aller('/depart', { viewTransition: true, replace: true }); }}>
                Réinitialiser
              </button>
            )}
          </div>
        </div>
        {enAppli() && <LigneRappel ouvert={ouvert} />}
        <button type="button" role="switch" aria-checked={theme === 'sombre'} className="menu__ligne" onClick={basculer}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
          </svg>
          <span>Mode sombre</span>
          <span className="menu__interrupteur" aria-hidden="true" />
        </button>
        <nav className="menu__liens" aria-label="Menu">
          <Link viewTransition to="/" className="menu__ligne" onClick={() => setOuvert(false)}>Accueil</Link>
          {commence && <Link viewTransition to="/alphabet" className="menu__ligne" onClick={() => setOuvert(false)}>Mon alphabet</Link>}
          <Link viewTransition to="/comment-ca-marche" className="menu__ligne" onClick={() => setOuvert(false)}>Comment ça marche</Link>
        </nav>
      </div>
    </div>
  );
}
