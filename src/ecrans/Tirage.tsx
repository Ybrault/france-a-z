import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AnimationTirage } from '../carte/AnimationTirage';
import { CarteFrance, ECHELLE_VILLE } from '../carte/CarteFrance';
import departements from '../carte/departements.json';
import { communesAdmissibles } from '../domaine/admissibles';
import { POP_MAX_GRANDE_VILLE, RAYON_PAR_DUREE, useDefi } from '../domaine/defi';
import { distanceKm } from '../domaine/geo';
import { peutRelancer, RELANCES_MAX, tirer } from '../domaine/tirage';
import { LETTRES, type Commune, type Duree, type Point, type Reglages, type Transport } from '../domaine/types';
import { chargerAeroports, chargerCommunes, chargerGares } from '../donnees/charger';
import { Lettres } from '../ui/Lettres';
import { animationsReduites, useCompteur } from '../ui/mouvement';
import './tirage.css';

const nombre = (n: number) => n.toLocaleString('fr-FR');
const RAYONS: (number | null)[] = [10, 20, 30, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000, null];
const POPULATIONS = [0, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];
const libellePop = (n: number) => (n === 0 ? 'Aucun minimum' : `${nombre(n)} hab. et plus`);
const DUREES: [Duree, string][] = [['weekend', 'Weekend'], ['semaine', 'Semaine'], ['libre', 'Libre']];
const TRANSPORTS: [Transport, string][] = [['voiture', 'Voiture'], ['train', 'Train'], ['avion', 'Avion']];
const nomDepartement = (code: string) => departements.find((d) => d.code === code)?.nom ?? code;
const libelleRayon = (km: number | null) => (km === null ? 'Toute la France' : `${nombre(km)} km`);

const CarteLocale = lazy(() => import('../carte/CarteLocale'));

function Compteur({ valeur }: { valeur: number }) {
  return <>{nombre(useCompteur(valeur))}</>;
}

type Donnees = { communes: Commune[]; gares: Point[]; aeroports: Point[] };
type Chargement = { lettre: string; donnees?: Donnees; erreur?: true };

export function Tirage() {
  const d = useDefi();
  const lettre = d.lettreCourante();
  const etat = lettre ? d.lettres[lettre] : undefined;
  const [reglages, setReglages] = useState<Reglages>(() => etat?.reglages ?? d.reglagesProposes());
  const [chargement, setChargement] = useState<Chargement | null>(null);
  const [animation, setAnimation] = useState<{ admissibles: Commune[]; cercleKm: number | null } | null>(null);
  const verrou = useRef(false);

  useEffect(() => {
    if (!lettre) return;
    let actif = true;
    Promise.all([chargerCommunes(lettre), chargerGares(), chargerAeroports()])
      .then(([communes, gares, aeroports]) => actif && setChargement({ lettre, donnees: { communes, gares, aeroports } }))
      .catch(() => actif && setChargement({ lettre, erreur: true }));
    return () => {
      actif = false;
    };
  }, [lettre]);

  const depart = d.depart;
  const donnees = chargement?.lettre === lettre ? chargement.donnees ?? null : null;
  const erreur = chargement?.lettre === lettre && chargement.erreur === true;
  const reglagesActifs = etat?.commune ? etat.reglages : reglages;
  const admissibles = useMemo(() => {
    if (!donnees || !depart) return null;
    const exclues = etat?.commune ? [...etat.ecartees, etat.commune.code] : [];
    return communesAdmissibles({ ...donnees, depart, reglages: reglagesActifs, exclues });
  }, [donnees, depart, reglagesActifs, etat]);

  if (!depart) return <Navigate to="/depart" replace />;
  if (!lettre) return <Navigate to="/alphabet" replace />;

  function lancer() {
    if (verrou.current || !admissibles || admissibles.communes.length === 0 || !lettre) return;
    verrou.current = true;
    const tiree = tirer(admissibles.communes);
    const instantane = { admissibles: admissibles.communes, cercleKm: admissibles.rayonEffectifKm };
    if (etat?.commune) d.relancer(lettre, tiree, admissibles.rayonEffectifKm);
    else d.enregistrerTirage(lettre, tiree, reglages, admissibles.rayonEffectifKm);
    if (animationsReduites()) verrou.current = false;
    else setAnimation(instantane);
  }

  const rang = LETTRES.indexOf(lettre) + 1;
  const tiree = etat?.commune ?? null;
  const elargi = admissibles?.elargi ?? false;

  return (
    <main className="tirage">
      <header className="tirage__entete">
        <Link viewTransition to="/alphabet" className="tirage__retour">Mon alphabet</Link>
        <span className="surtitre">Lettre {rang} sur 26</span>
      </header>

      <div className="tirage__carte">
        <span className="tirage__lettre" aria-hidden="true" key={lettre}>{lettre}</span>
        <CarteFrance
          depart={depart}
          cercleKm={tiree ? etat!.rayonEffectifKm : admissibles?.rayonEffectifKm ?? reglages.rayonKm}
          points={tiree ? undefined : admissibles?.communes}
          punaise={tiree ? { ...tiree, libelle: tiree.nom } : null}
          departementActif={tiree?.dep}
          camera={tiree ? { centre: tiree, echelle: ECHELLE_VILLE } : null}
        />
        {tiree && !animation && (
          <Suspense fallback={null}>
            <CarteLocale key={tiree.code} centre={tiree} libelle={tiree.nom} />
          </Suspense>
        )}
      </div>

      <section className="tirage__panneau">
        <h1 className="visuellement-cache">Lettre {lettre}</h1>
        {tiree ? (
          <div role="status" className="resultat" key={tiree.code}>
            <p className="surtitre">Ta commune en {lettre}</p>
            <h2 className="resultat__nom"><Lettres texte={tiree.nom} delaiMs={150} /></h2>
            <p className="resultat__infos">
              {nomDepartement(tiree.dep)} ({tiree.dep}) · <Compteur valeur={Math.round(distanceKm(depart, tiree))} /> km de {depart.libelle} · <Compteur valeur={tiree.pop} /> habitants
            </p>
            {etat!.rayonEffectifKm !== etat!.reglages.rayonKm && (
              <p className="note">Rayon élargi à {libelleRayon(etat!.rayonEffectifKm).toLowerCase()} pour cette lettre : pas assez de communes en {lettre} plus près.</p>
            )}
            <div className="resultat__actions">
              <Link viewTransition className="bouton" to={`/fiche/${tiree.code}`}>Découvrir la fiche</Link>
              {admissibles && peutRelancer(etat!.relances, admissibles.communes.length) && (
                <button type="button" className="bouton bouton--discret" onClick={lancer}>
                  Relancer (reste {RELANCES_MAX - etat!.relances})
                </button>
              )}
            </div>
          </div>
        ) : (
          <form className="reglages" onSubmit={(e) => { e.preventDefault(); lancer(); }}>
            <div className="reglages__champ">
              <label htmlFor="rayon">Rayon</label>
              <output htmlFor="rayon" className="reglages__valeur">{libelleRayon(reglages.rayonKm)}</output>
              <input
                id="rayon" type="range" min={0} max={RAYONS.length - 1} step={1}
                value={Math.max(0, RAYONS.indexOf(reglages.rayonKm))}
                aria-valuetext={libelleRayon(reglages.rayonKm)}
                onChange={(e) => setReglages({ ...reglages, rayonKm: RAYONS[Number(e.target.value)] })}
              />
            </div>

            <fieldset className="reglages__groupe">
              <legend>Durée</legend>
              {DUREES.map(([valeur, libelle]) => (
                <label key={valeur} className="pastille">
                  <input type="radio" name="duree" checked={reglages.duree === valeur} onChange={() => setReglages({ ...reglages, duree: valeur, rayonKm: RAYON_PAR_DUREE[valeur] })} />
                  <span>{libelle}</span>
                </label>
              ))}
            </fieldset>

            <fieldset className="reglages__groupe">
              <legend>Transport</legend>
              {TRANSPORTS.map(([valeur, libelle]) => (
                <label key={valeur} className="pastille">
                  <input
                    type="checkbox" checked={reglages.transports.includes(valeur)}
                    onChange={(e) => setReglages({ ...reglages, transports: e.target.checked ? [...reglages.transports, valeur] : reglages.transports.filter((t) => t !== valeur) })}
                  />
                  <span>{libelle}</span>
                </label>
              ))}
            </fieldset>

            <div className="reglages__champ">
              <label htmlFor="population">Taille de la commune</label>
              <output htmlFor="population" className="reglages__valeur reglages__valeur--petite">{libellePop(reglages.popMin ?? 0)}</output>
              <input
                id="population" type="range" min={0} max={POPULATIONS.length - 1} step={1}
                value={Math.max(0, POPULATIONS.indexOf(reglages.popMin ?? 0))}
                aria-valuetext={libellePop(reglages.popMin ?? 0)}
                onChange={(e) => setReglages({ ...reglages, popMin: POPULATIONS[Number(e.target.value)] })}
              />
              <label className="reglages__option">
                <input
                  type="checkbox" checked={reglages.popMax != null}
                  onChange={(e) => setReglages({ ...reglages, popMax: e.target.checked ? POP_MAX_GRANDE_VILLE : null })}
                />
                <span>Éviter les grandes villes (plus de {nombre(POP_MAX_GRANDE_VILLE)} habitants)</span>
              </label>
            </div>

            <p className="note" aria-live="polite">
              {erreur && 'Impossible de charger les communes. Vérifie ta connexion puis recharge la page.'}
              {!erreur && !admissibles && 'Chargement des communes…'}
              {admissibles && admissibles.communes.length === 0 && `Aucune commune en ${lettre} avec ces réglages. Baisse la taille minimale ou ajoute un transport.`}
              {admissibles && admissibles.communes.length > 0 && (
                <>
                  <strong><Compteur valeur={admissibles.communes.length} /> commune{admissibles.communes.length > 1 ? 's' : ''} en {lettre}</strong>
                  {elargi
                    ? ` : rayon élargi à ${libelleRayon(admissibles.rayonEffectifKm).toLowerCase()} pour cette lettre.`
                    : reglages.rayonKm === null ? ' dans toute la France.' : ' dans ce rayon.'}
                </>
              )}
            </p>

            <button type="submit" className="bouton" disabled={!admissibles || admissibles.communes.length === 0}>
              Tirer ma commune en {lettre}
            </button>
          </form>
        )}
      </section>

      {animation && tiree && (
        <AnimationTirage
          lettre={lettre} depart={depart} resultat={tiree} admissibles={animation.admissibles} cercleKm={animation.cercleKm}
          onFin={() => { verrou.current = false; setAnimation(null); }}
        />
      )}
    </main>
  );
}
