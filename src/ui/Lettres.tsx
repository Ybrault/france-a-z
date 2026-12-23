import type { CSSProperties } from 'react';
import './lettres.css';

/** Texte qui apparaît lettre par lettre. Lu d'un bloc par les lecteurs d'écran. */
export function Lettres({ texte, delaiMs = 0 }: { texte: string; delaiMs?: number }) {
  const morceaux = texte.split(/(\s+)|(?<=[-'’])/).filter(Boolean);
  const plusLong = Math.max(...morceaux.map((m) => m.length));
  // Rang de la première lettre de chaque morceau : l'apparition file d'un bout à l'autre du nom.
  const rangs = morceaux.map((_, m) => morceaux.slice(0, m).join('').length);
  return (
    <span className="lettres" aria-label={texte} role="text" style={{ '--n': plusLong } as CSSProperties}>
      {morceaux.map((mot, m) =>
        /^\s+$/.test(mot) ? (
          <span key={m} aria-hidden="true"> </span>
        ) : (
          <span key={m} className="lettres__mot" aria-hidden="true">
            {[...mot].map((c, i) => (
              <span key={i} className="lettres__lettre" style={{ '--d': `${delaiMs + (rangs[m] + i) * 32}ms` } as CSSProperties}>
                {c}
              </span>
            ))}
          </span>
        ),
      )}
    </span>
  );
}
