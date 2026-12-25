import { horairesEnFrancais } from '../fiche/horaires';
import type { ReactNode } from 'react';
import departements from '../carte/departements.json';
import { distanceKm } from '../domaine/geo';
import type { Commune, Point } from '../domaine/types';
import type { PointNomme } from '../donnees/charger';
import type { Office } from '../donnees/offices';
import type { EnBref, Fiche, Lieu } from '../fiche/types';
import { Itineraire } from '../ui/Itineraire';
import { Offices } from './Offices';

export const nombre = (n: number) => n.toLocaleString('fr-FR');
export const nomDepartement = (code: string) => departements.find((d) => d.code === code)?.nom ?? code;
const lienCarte = (p: Point) => `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=17/${p.lat}/${p.lon}`;
const dateLongue = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export type Acces = { gare: ReturnType<typeof plusProche> };

export function plusProche(c: Commune, points: PointNomme[]): { nom: string; km: number } | null {
  let meilleur: { nom: string; km: number } | null = null;
  for (const p of points) {
    const km = distanceKm(c, p);
    if (!meilleur || km < meilleur.km) meilleur = { nom: p.nom, km };
  }
  return meilleur;
}

function Rubrique({ titre, children }: { titre: string; children: ReactNode }) {
  const id = `r-${titre.replace(/[^a-zA-Z]/g, '')}`;
  return (
    <section className="rubrique" aria-labelledby={id}>
      <h2 id={id}>{titre}</h2>
      {children}
    </section>
  );
}

function Adresses({ lieux, vide }: { lieux: Lieu[]; vide: string }) {
  if (lieux.length === 0) return <p className="note">{vide}</p>;
  return (
    <ul className="adresses">
      {lieux.map((l) => (
        <li key={l.osmId ?? l.nom}>
          <a href={l.site ?? lienCarte(l)} target="_blank" rel="noreferrer noopener" className="adresses__nom">{l.nom}</a>
          <span className="adresses__infos">
            {[l.type, l.detail, l.distanceKm ? `à ${l.distanceKm} km` : null].filter(Boolean).join(' · ')}
          </span>
          {l.horaires && <span className="adresses__horaires">Horaires (à vérifier) : {horairesEnFrancais(l.horaires)}</span>}
        </li>
      ))}
    </ul>
  );
}

function BlocEnBref({ infos }: { infos: EnBref }) {
  const lignes: [string, string][] = [];
  if (infos.gentile) lignes.push(['Habitants', infos.gentile]);
  if (infos.superficieKm2) lignes.push(['Superficie', `${nombre(infos.superficieKm2)} km²`]);
  if (infos.altitudesM) {
    const [min, max] = infos.altitudesM;
    lignes.push(['Altitude', min === max ? `${nombre(min)} m` : `de ${nombre(min)} à ${nombre(max)} m`]);
  }
  if (infos.jumelages?.length) lignes.push(['Jumelée avec', infos.jumelages.join(', ')]);
  return (
    <Rubrique titre="En bref">
      {lignes.length > 0 && <dl className="en-bref">{lignes.map(([nom, valeur]) => <div key={nom}><dt>{nom}</dt><dd>{valeur}</dd></div>)}</dl>}
      {infos.site && <div className="fiche__liens"><a className="bouton bouton--discret" href={infos.site} target="_blank" rel="noreferrer noopener">Site officiel</a></div>}
    </Rubrique>
  );
}

/** Contenu d'une fiche, sans état : partagé par la fiche du jeu et les pages publiques des communes. */
export function RubriquesFiche({ fiche, commune, acces, offices = [], partenaires = true }: { fiche: Fiche; commune: Commune; acces: Acces | null; offices?: Office[]; partenaires?: boolean }) {
  const sansOsm = fiche.manquantes.includes('OpenStreetMap');
  return (
    <>
      {fiche.presentation && <p className="fiche__presentation">{fiche.presentation}</p>}
      {fiche.enBref && <BlocEnBref infos={fiche.enBref} />}
      {fiche.anecdote && (
        <Rubrique titre="L’anecdote"><p>{fiche.anecdote}</p></Rubrique>
      )}

      <Rubrique titre="À faire">
        {fiche.aFaire.length === 0 && sansOsm ? (
          <p className="note">Sites à voir indisponibles pour l’instant.</p>
        ) : fiche.aFaire.length === 0 ? (
          <p className="note">Aucun site répertorié ici ni aux alentours. Le plaisir sera de flâner.</p>
        ) : (
          <ol className="a-faire">
            {fiche.aFaire.map((a) => (
              <li key={a.titre}>
                {a.lieu ? <a href={lienCarte(a.lieu)} target="_blank" rel="noreferrer noopener">{a.titre}</a> : <strong>{a.titre}</strong>}
                <span>{a.texte}</span>
              </li>
            ))}
          </ol>
        )}
      </Rubrique>

      <Rubrique titre="Où manger">
        <Adresses lieux={fiche.manger} vide={sansOsm ? 'Adresses indisponibles pour l’instant.' : 'Aucune adresse trouvée pour manger sur place. Prévois un pique-nique ou regarde les communes voisines.'} />
      </Rubrique>
      <Rubrique titre="Où dormir">
        <Adresses lieux={fiche.dormir} vide={sansOsm ? 'Hébergements indisponibles pour l’instant.' : 'Aucun hébergement trouvé sur place. Regarde les communes voisines.'} />
      </Rubrique>

      {fiche.personnalites.length > 0 && (
        <Rubrique titre="Personnalités">
          <ul className="liste-simple">
            {fiche.personnalites.map((p) => (
              <li key={p.nom}><strong>{p.nom}</strong>{p.role && <span> · {p.role}</span>}</li>
            ))}
          </ul>
        </Rubrique>
      )}
      {fiche.tournages.length > 0 && (
        <Rubrique titre="Tournages">
          <ul className="liste-simple">
            {fiche.tournages.map((t) => (
              <li key={t.titre}><strong>{t.titre}</strong>{t.annee && <span> · {t.annee}</span>}</li>
            ))}
          </ul>
        </Rubrique>
      )}

      {offices.length > 0 && (
        <Rubrique titre={offices.length > 1 ? 'Offices de tourisme' : offices[0].km ? 'Office de tourisme le plus proche' : 'Office de tourisme'}>
          <Offices offices={offices} />
        </Rubrique>
      )}

      <Rubrique titre="S’y rendre">
        <ul className="liste-simple">
          {acces?.gare && <li><strong>Gare la plus proche</strong> · {acces.gare.nom}, à {nombre(Math.round(acces.gare.km))} km</li>}
        </ul>
        <div className="fiche__liens">
          <Itineraire vers={commune} />
          <a className="bouton bouton--discret" target="_blank" rel="noreferrer noopener" href="https://www.sncf-connect.com/">Billets de train</a>
        </div>
      </Rubrique>

      {partenaires && (
        <Rubrique titre="Bons plans partenaires">
        <p className="note">Bientôt ici : les bons plans des commerçants de {commune.nom}.</p>
        </Rubrique>
      )}

      <footer className="fiche__sources">
        <p>
          Sources :{' '}
          {fiche.sources.length === 0 ? 'aucune source disponible pour cette commune.' : fiche.sources.map((s, i) => (
            <span key={s.url}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noreferrer noopener">{s.libelle}</a></span>
          ))}
          {offices.length > 0 && <>, <a href="https://www.datatourisme.fr/" target="_blank" rel="noreferrer noopener">DATAtourisme (Licence Ouverte)</a></>}
          {fiche.image && <>. Photo : <a href={fiche.image.page} target="_blank" rel="noreferrer noopener">Wikimedia Commons</a></>}
        </p>
        <p>Vérifiée le {dateLongue(fiche.verifieeLe)}. Les horaires et l’ouverture des adresses sont à confirmer avant de partir.</p>
      </footer>
    </>
  );
}
