import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import departements from '../carte/departements.json';
import { useDefi } from '../domaine/defi';
import { distanceKm } from '../domaine/geo';
import { LETTRES, type Commune, type Point } from '../domaine/types';
import { chargerAeroports, chargerGares, type PointNomme } from '../donnees/charger';
import { sourceFiches } from '../fiche/source';
import type { EnBref, Fiche, Lieu } from '../fiche/types';
import { compterEvenement } from '../ui/stats';
import { Lettres } from '../ui/Lettres';
import './fiche.css';
import { useEcran } from '../ui/ecran';

const nombre = (n: number) => n.toLocaleString('fr-FR');
const nomDepartement = (code: string) => departements.find((d) => d.code === code)?.nom ?? code;
const lienCarte = (p: Point) => `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=17/${p.lat}/${p.lon}`;
const dateLongue = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function plusProche(c: Commune, points: PointNomme[]): { nom: string; km: number } | null {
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
          {l.horaires && <span className="adresses__horaires">Horaires (à vérifier) : {l.horaires}</span>}
        </li>
      ))}
    </ul>
  );
}

function BlocEnBref({ infos }: { infos: EnBref }) {
  const lignes: [string, string][] = [];
  if (infos.gentile) lignes.push(['Habitants', infos.gentile]);
  if (infos.superficieKm2) lignes.push(['Superficie', `${nombre(infos.superficieKm2)} km²`]);
  if (infos.altitudeM !== undefined) lignes.push(['Altitude', `environ ${nombre(infos.altitudeM)} m`]);
  if (infos.jumelages?.length) lignes.push(['Jumelée avec', infos.jumelages.join(', ')]);
  return (
    <Rubrique titre="En bref">
      {lignes.length > 0 && <dl className="en-bref">{lignes.map(([nom, valeur]) => <div key={nom}><dt>{nom}</dt><dd>{valeur}</dd></div>)}</dl>}
      {infos.site && <div className="fiche__liens"><a className="bouton bouton--discret" href={infos.site} target="_blank" rel="noreferrer noopener">Site officiel</a></div>}
    </Rubrique>
  );
}

export function FicheCommune() {
  const { code } = useParams();
  const aller = useNavigate();
  const depart = useDefi((d) => d.depart);
  const lettres = useDefi((d) => d.lettres);
  const courante = useDefi((d) => d.lettreCourante());
  const marquerFaite = useDefi((d) => d.marquerFaite);
  const lettre = LETTRES.find((l) => lettres[l]?.commune?.code === code);
  const commune = lettre ? lettres[lettre]!.commune! : null;
  useEcran(commune?.nom ?? 'Fiche indisponible');

  const [resultat, setResultat] = useState<{ code: string; fiche: Fiche } | null>(null);
  const [essai, setEssai] = useState(0);
  const [imageCassee, setImageCassee] = useState<string | null>(null);
  const [trajet, setTrajet] = useState<{ code: string; gare: ReturnType<typeof plusProche>; aeroport: ReturnType<typeof plusProche> } | null>(null);

  useEffect(() => {
    if (!commune) return;
    let actif = true;
    sourceFiches.obtenir(commune).then((fiche) => actif && setResultat({ code: commune.code, fiche }));
    Promise.all([chargerGares(), chargerAeroports()])
      .then(([gares, aeroports]) => actif && setTrajet({ code: commune.code, gare: plusProche(commune, gares), aeroport: plusProche(commune, aeroports) }))
      .catch(() => undefined);
    return () => {
      actif = false;
    };
  }, [commune, essai]);

  if (!commune || !lettre) {
    return (
      <main className="page fiche">
        <h1>Fiche indisponible</h1>
        <p>Cette commune n’a pas encore été tirée dans ton alphabet.</p>
        <Link viewTransition className="bouton" to="/alphabet">Mon alphabet</Link>
      </main>
    );
  }

  const fiche = resultat?.code === commune.code ? resultat.fiche : null;
  const image = fiche?.image && fiche.image.url !== imageCassee ? fiche.image : null;
  const sansOsm = fiche?.manquantes.includes('OpenStreetMap') ?? false;
  const acces = trajet?.code === commune.code ? trajet : null;
  const aFaire = lettre === courante && !lettres[lettre]!.faite;

  return (
    <main className="fiche">
      <header className={`fiche__entete${image ? ' fiche__entete--image' : ''}`}>
        {image && <img src={image.url} alt="" className="fiche__image" onError={() => setImageCassee(image.url)} />}
        <div className="fiche__titre">
          <Link viewTransition to="/alphabet" className="fiche__retour">Mon alphabet</Link>
          <p className="fiche__lettre" aria-hidden="true">{lettre}</p>
          <h1><Lettres texte={commune.nom} /></h1>
          <p className="fiche__infos">
            {nomDepartement(commune.dep)} ({commune.dep}) · {nombre(commune.pop)} habitants
            {depart && <> · {nombre(Math.round(distanceKm(depart, commune)))} km de {depart.libelle}</>}
          </p>
        </div>
      </header>

      <div className="fiche__corps">
        {!fiche && (
          <p className="fiche__attente" role="status">
            <span className="fiche__points" aria-hidden="true" /> Préparation de la fiche : elle arrive…
          </p>
        )}

        {fiche && (
          <div className="cascade">
            {fiche.manquantes.length > 0 && (
              <p role="alert" className="fiche__alerte">
                <span>Fiche incomplète : {fiche.manquantes.join(', ')} n’{fiche.manquantes.length > 1 ? 'ont' : 'a'} pas répondu.</span>
                <button type="button" className="bouton bouton--discret" onClick={() => { setResultat(null); setEssai((n) => n + 1); }}>Réessayer</button>
              </p>
            )}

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

            <Rubrique titre="S’y rendre">
              <ul className="liste-simple">
                {acces?.gare && <li><strong>Gare la plus proche</strong> · {acces.gare.nom}, à {nombre(Math.round(acces.gare.km))} km</li>}
                {acces?.aeroport && <li><strong>Aéroport le plus proche</strong> · {acces.aeroport.nom}, à {nombre(Math.round(acces.aeroport.km))} km</li>}
              </ul>
              <div className="fiche__liens">
                <a className="bouton bouton--discret" target="_blank" rel="noreferrer noopener" href={`https://www.google.com/maps/dir/?api=1&destination=${commune.lat},${commune.lon}`}>Itinéraire</a>
                <a className="bouton bouton--discret" target="_blank" rel="noreferrer noopener" href="https://www.sncf-connect.com/">Billets de train</a>
              </div>
            </Rubrique>

            <Rubrique titre="Bons plans partenaires">
              <p className="note">Bientôt ici : les bons plans des commerçants de {commune.nom}.</p>
            </Rubrique>

            <footer className="fiche__sources">
              <p>
                Sources :{' '}
                {fiche.sources.length === 0 ? 'aucune source disponible pour cette commune.' : fiche.sources.map((s, i) => (
                  <span key={s.url}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noreferrer noopener">{s.libelle}</a></span>
                ))}
                {fiche.image && <>. Photo : <a href={fiche.image.page} target="_blank" rel="noreferrer noopener">Wikimedia Commons</a></>}
              </p>
              <p>Vérifiée le {dateLongue(fiche.verifieeLe)}. Les horaires et l’ouverture des adresses sont à confirmer avant de partir.</p>
            </footer>
          </div>
        )}
      </div>

      {aFaire && (
        <div className="fiche__action">
          <button type="button" className="bouton" onClick={() => { marquerFaite(lettre); compterEvenement(`Lettre faite : ${lettre}`); aller('/alphabet', { viewTransition: true }); }}>
            J’ai fait la lettre {lettre}
          </button>
        </div>
      )}
    </main>
  );
}
