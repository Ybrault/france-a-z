import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDefi } from '../domaine/defi';
import { sansArticle } from '../domaine/lettre';
import { LETTRES } from '../domaine/types';
import vitrine from '../donnees/vitrine.json';
import { BadgeAppStore } from '../ui/BadgeAppStore';
import { animationsReduites } from '../ui/mouvement';
import './accueil.css';
import { useEcran } from '../ui/ecran';

// La carte (contours des départements) pèse lourd : elle arrive après le texte, dans un cadre déjà réservé.
const CarteFrance = lazy(() => import('../carte/CarteFrance').then((m) => ({ default: m.CarteFrance })));

const DUREE_LETTRE_MS = 2800;

/** Met en avant la lettre qui compte : « Le Havre » → Le <b>H</b>avre. */
function Initiale({ nom }: { nom: string }) {
  const debut = nom.length - sansArticle(nom).length;
  return (
    <>
      {nom.slice(0, debut)}
      <b>{nom[debut]}</b>
      {nom.slice(debut + 1)}
    </>
  );
}

export function Accueil() {
  useEcran('La France de A à Z');
  const depart = useDefi((d) => d.depart);
  const courante = useDefi((d) => d.lettreCourante());
  const commence = useDefi((d) => Object.keys(d.lettres).length > 0);

  const [rang, setRang] = useState(0);
  useEffect(() => {
    if (animationsReduites()) return;
    const minuterie = window.setInterval(() => setRang((r) => (r + 1) % LETTRES.length), DUREE_LETTRE_MS);
    return () => clearInterval(minuterie);
  }, []);
  const lettre = LETTRES[rang];
  const villes = vitrine[lettre].map((v) => ({ ...v, libelle: v.nom }));

  return (
    <main className="accueil">
      <div className="accueil__texte cascade">
        <p className="marque" translate="no">ABC<b>Détour</b></p>
        <h1>
          <span className="accueil__ligne"><b>26</b> lettres.</span> <span className="accueil__ligne"><b>26</b> destinations.</span>{' '}
          <em>Découvre la France de A à Z.</em>
        </h1>
        <p className="accueil__promesse">
          Et si tu découvrais la France autrement ? Une lettre, une commune tirée au sort, une nouvelle escapade. Du&nbsp;A au Z, laisse le hasard
          choisir ta destination et retrouve le plaisir de&nbsp;l’inattendu.
        </p>
        {commence && courante ? (
          <Link viewTransition className="bouton" to="/tirage">Reprendre à la lettre {courante}</Link>
        ) : commence ? (
          <Link viewTransition className="bouton" to="/alphabet">Voir mon alphabet</Link>
        ) : (
          <Link viewTransition className="bouton" to={depart ? '/tirage' : '/depart'}>Commencer mon alphabet</Link>
        )}
        <BadgeAppStore />
      </div>

      {/* Démonstration du principe : une lettre, des communes qui commencent par elle. Décorative pour les lecteurs d'écran. */}
      <div className="accueil__demo" aria-hidden="true">
        <div className="accueil__vitrine" key={lettre}>
          <span className="accueil__lettre">{lettre}</span>
          <span className="accueil__comme">comme…</span>
          <ul>
            {villes.map((v, i) => (
              <li key={v.nom} style={{ animationDelay: `${250 + i * 160}ms` }}><Initiale nom={v.nom} /></li>
            ))}
          </ul>
        </div>
        <div className="accueil__carte">
          <Suspense fallback={null}><CarteFrance punaises={villes} /></Suspense>
        </div>
      </div>
        <ol className="accueil__etapes cascade">
          <li>
            <strong>Définis ton terrain de jeu</strong>
            <span>Choisis ton point de départ, ton rayon d’exploration et ton moyen de transport.</span>
          </li>
          <li>
            <strong>Laisse le hasard décider</strong>
            <span>Une lettre, un tirage au sort, une nouvelle destination à explorer.</span>
          </li>
          <li>
            <strong>Vis l’aventure</strong>
            <span>Découvre les incontournables, les bonnes adresses, les lieux insolites et partage ton expérience.</span>
          </li>
        </ol>
    </main>
  );
}
