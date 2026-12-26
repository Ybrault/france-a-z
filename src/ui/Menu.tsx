import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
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

/** Accès à un écran. L'écran affiché est signalé, à l'œil comme au lecteur d'écran. */
function Lien({ vers, trace, fermer, children }: { vers: string; trace: string; fermer: () => void; children: ReactNode }) {
  const ici = useLocation().pathname === vers;
  return (
    <Link viewTransition to={vers} className="menu__ligne menu__lien" aria-current={ici ? 'page' : undefined} onClick={fermer}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={trace} /></svg>
      {children}
    </Link>
  );
}

/** Menu de tous les écrans : où aller (accueil en tête, comme partout), réglages (départ, rappel, mode sombre), aide. */
export function Menu() {
  const [ouvert, setOuvert] = useState(false);
  const [theme, basculer] = useTheme();
  const depart = useDefi((d) => d.depart);
  const commence = useDefi((d) => Object.keys(d.lettres).length > 0);
  const faites = useDefi((d) => Object.values(d.lettres).filter((l) => l?.faite).length);
  const oublierDepart = useDefi((d) => d.oublierDepart);
  const aller = useNavigate();
  const { pathname } = useLocation();
  const id = useId();
  const cadre = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const fermer = () => setOuvert(false);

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
        <nav className="menu__groupe" aria-label="Écrans">
          <Lien vers="/" trace="M4 11 12 4l8 7v9h-5.5v-5h-5v5H4z" fermer={fermer}>Accueil</Lien>
          {commence && (
            <Lien vers="/alphabet" trace="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v5H4zM14 15h6v5h-6z" fermer={fermer}>
              Mon alphabet <span className="menu__avancee">{faites} sur 26</span>
            </Lien>
          )}
        </nav>
        <div className="menu__groupe">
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
        </div>
        <div className="menu__groupe">
          <Lien vers="/comment-ca-marche" trace="M9.2 9.3a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1-1.4 2M12 17.2v.1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" fermer={fermer}>Comment ça marche</Lien>
        </div>
      </div>
    </div>
  );
}
