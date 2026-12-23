import type { CSSProperties } from 'react';
import './lettres.css';

/** Texte qui apparaît lettre par lettre. Lu d'un bloc par les lecteurs d'écran. */
export function Lettres({ texte, delaiMs = 0 }: { texte: string; delaiMs?: number }) {
  return (
    <span className="lettres" aria-label={texte} role="text">
      {texte.split(/(\s+)/).map((mot, m) =>
        /^\s+$/.test(mot) ? (
          <span key={m} aria-hidden="true"> </span>
        ) : (
          <span key={m} className="lettres__mot" aria-hidden="true">
            {[...mot].map((c, i) => (
              <span key={i} className="lettres__lettre" style={{ '--d': `${delaiMs + (m * 2 + i) * 32}ms` } as CSSProperties}>
                {c}
              </span>
            ))}
          </span>
        ),
      )}
    </span>
  );
}
