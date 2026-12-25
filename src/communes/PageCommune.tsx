import { distanceKm } from '../domaine/geo';
import { lettreDeCommune } from '../domaine/lettre';
import { LETTRES, type Commune } from '../domaine/types';
import type { Office } from '../donnees/offices';
import type { Fiche } from '../fiche/types';
import { nombre, nomDepartement, RubriquesFiche, type Acces } from '../ecrans/Rubriques';
import { BadgeAppStore } from '../ui/BadgeAppStore';
import { adresse, aLaCommune } from './public';

/** Pages publiques : du HTML seul, sans l'application. Les liens sont donc de vrais liens. */
function Pied() {
  return (
    <>
    <BadgeAppStore />
    <footer className="pied">
      <a href="/">ABCDétour</a>
      <a href="/communes">Communes de A à Z</a>
      <a href="/comment-ca-marche">Comment ça marche</a>
      <a href="/mentions">Mentions et sources</a>
    </footer>
    </>
  );
}

export function PageCommune({ commune, fiche, acces, offices, proches }: { commune: Commune; fiche: Fiche; acces: Acces | null; offices?: Office[]; proches: Commune[] }) {
  const lettre = lettreDeCommune(commune.nom);
  return (
    <>
      <main className="fiche fiche--publique">
        <header className={`fiche__entete${fiche.image ? ' fiche__entete--image' : ''}`}>
          {fiche.image && <img src={fiche.image.url} alt={`Vue de ${commune.nom}`} className="fiche__image" fetchPriority="high" />}
          <div className="fiche__titre">
            <a href={`/communes#${lettre}`} className="fiche__retour">Communes en {lettre}</a>
            <h1>Que faire {aLaCommune(commune.nom)}&nbsp;?</h1>
            <p className="fiche__infos">{nomDepartement(commune.dep)} ({commune.dep}) · {nombre(commune.pop)} habitants</p>
          </div>
        </header>
        <div className="fiche__corps">
          <RubriquesFiche fiche={fiche} commune={commune} acces={acces} offices={offices} partenaires={false} />
          {proches.length > 0 && (
            <section className="rubrique" aria-labelledby="r-proches">
              <h2 id="r-proches">À découvrir aussi</h2>
              <ul className="liste-simple">
                {proches.map((p) => <li key={p.code}><a href={adresse(p)}>{p.nom}</a><span> · à {Math.max(1, Math.round(distanceKm(commune, p)))} km</span></li>)}
              </ul>
            </section>
          )}
          <aside className="appel">
            <h2>Et si le hasard choisissait ta prochaine destination&nbsp;?</h2>
            <p>Une lettre, une commune tirée au sort, une nouvelle escapade. C’est gratuit et sans compte.</p>
            <a className="bouton" href="/depart">Tirer ma commune en A</a>
          </aside>
        </div>
      </main>
      <Pied />
    </>
  );
}

export function PageCommunes({ communes }: { communes: Commune[] }) {
  const parLettre = new Map(LETTRES.map((l) => [l, [] as Commune[]]));
  for (const c of communes) parLettre.get(lettreDeCommune(c.nom))!.push(c);
  const presentes = LETTRES.filter((l) => parLettre.get(l)!.length > 0);
  return (
    <>
      <main className="mentions communes">
        <a href="/" className="mentions__retour">Accueil</a>
        <p className="surtitre">ABCDétour</p>
        <h1>Communes à découvrir, de A à Z</h1>
        <p>Lieux à voir, où manger, où dormir : une sélection de {nombre(communes.length)} communes de France, classées par lettre. Le tirage au sort, lui, pioche dans toutes les communes de France métropolitaine.</p>
        <nav className="communes__lettres" aria-label="Aller à une lettre">{presentes.map((l) => <a key={l} href={`#${l}`}>{l}</a>)}</nav>
        {presentes.map((l) => (
          <section key={l} id={l} aria-labelledby={`l-${l}`}>
            <h2 id={`l-${l}`}>{l}</h2>
            <ul className="communes__liste">
              {parLettre.get(l)!.sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((c) => <li key={c.code}><a href={adresse(c)}>{c.nom}</a> <span>({c.dep})</span></li>)}
            </ul>
          </section>
        ))}
        <a className="bouton" href="/depart">Laisser le hasard choisir</a>
      </main>
      <Pied />
    </>
  );
}
