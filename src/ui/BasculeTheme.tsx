import { useState } from 'react';

type Theme = 'clair' | 'sombre';
const COULEUR_BARRE: Record<Theme, string> = { clair: '#fff9ee', sombre: '#0f1532' };

/** Bouton clair / sombre. Le thème initial est posé par `public/theme.js` (choix mémorisé, sinon réglage du système). */
export function BasculeTheme() {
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

  return (
    <button type="button" className="bascule-theme" onClick={basculer} aria-label={theme === 'sombre' ? 'Passer en mode clair' : 'Passer en mode sombre'}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        {theme === 'sombre' ? (
          <>
            <circle cx="12" cy="12" r="4.5" />
            <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        )}
      </svg>
    </button>
  );
}
