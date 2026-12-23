import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CarteFrance } from '../carte/CarteFrance';
import { useDefi } from '../domaine/defi';
import { LETTRES } from '../domaine/types';
import { animationsReduites } from '../ui/mouvement';
import './accueil.css';

export function Accueil() {
  const depart = useDefi((d) => d.depart);
  const courante = useDefi((d) => d.lettreCourante());
  const commence = useDefi((d) => Object.keys(d.lettres).length > 0);

  const [rang, setRang] = useState(0);
  useEffect(() => {
    if (animationsReduites()) return;
    const minuterie = window.setInterval(() => setRang((r) => (r + 1) % LETTRES.length), 1300);
    return () => clearInterval(minuterie);
  }, []);

  return (
    <main className="accueil">
      <div className="accueil__texte cascade">
        <p className="surtitre">26 lettres · 26 communes · 1 pays</p>
        <h1>
          La France, <em>de A à Z</em>
        </h1>
        <p className="accueil__promesse">
          Une lettre, une commune tirée au sort près de chez toi. Tu y vas, tu la racontes, tu passes à la lettre suivante.
        </p>
        {commence && courante ? (
          <Link viewTransition className="bouton" to="/tirage">Reprendre à la lettre {courante}</Link>
        ) : commence ? (
          <Link viewTransition className="bouton" to="/alphabet">Voir mon alphabet</Link>
        ) : (
          <Link viewTransition className="bouton" to={depart ? '/tirage' : '/depart'}>Commencer mon alphabet</Link>
        )}
        <ol className="accueil__etapes">
          <li><strong>Choisis</strong> ton point de départ, un rayon, un moyen de transport.</li>
          <li><strong>Tire</strong> ta commune : la punaise se plante sur la carte.</li>
          <li><strong>Pars</strong> avec la fiche : quoi faire, où manger, où dormir.</li>
        </ol>
      </div>
      <div className="accueil__carte" aria-hidden="true">
        <span className="accueil__lettre" key={rang}>{LETTRES[rang]}</span>
        <CarteFrance depart={depart} />
      </div>
    </main>
  );
}
