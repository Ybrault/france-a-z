import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AnimationTirage } from '../carte/AnimationTirage';
import { CarteFrance, ECHELLE_VILLE } from '../carte/CarteFrance';
import departements from '../carte/departements.json';
import { communesAdmissibles, estChezToi, GARE_VELO_MAX_KM, parLaRoute, VELO_MAX_KM } from '../domaine/admissibles';
import { changerTransports, POP_MAX_GRANDE_VILLE, rayonPropose, useDefi } from '../domaine/defi';
import { distanceKm } from '../domaine/geo';
import { raisonDuTri } from '../domaine/tri';
import { peutRelancer, RELANCES_MAX, tirer } from '../domaine/tirage';
import { LETTRES, type Commune, type Duree, type Reglages, type Transport } from '../domaine/types';
import { chargerCommunes, chargerGares, type PointNomme } from '../donnees/charger';
import { prechargerFiche } from '../fiche/source';
import { Lettres } from '../ui/Lettres';
import { compterEvenement } from '../ui/compteur';
import { animationsReduites, useCompteur } from '../ui/mouvement';
import { plusProche } from './Rubriques';
import './tirage.css';
import { useEcran } from '../ui/ecran';

const nombre = (n: number) => n.toLocaleString('fr-FR');
const RAYONS: (number | null)[] = [10, 20, 30, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000, null];
const DISTANCES_MIN = [0, 10, 20, 25, 30, 50, 75, 100, 150, 200, 300];
const POPULATIONS = [0, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];
const libellePop = (n: number) => (n === 0 ? 'Aucun minimum' : `${nombre(n)} hab. et plus`);
const DUREES: [Duree, string][] = [['weekend', 'Week-end'], ['semaine', 'Semaine'], ['libre', 'Libre']];
const TRANSPORTS: [Transport, string][] = [['voiture', 'Voiture'], ['moto', 'Moto'], ['train', 'Train'], ['velo', 'Vélo']];
const nomDepartement = (code: string) => departements.find((d) => d.code === code)?.nom ?? code;
const libelleRayon = (km: number | null) => (km === null ? 'Toute la France' : `${nombre(km)} km`);
const libelleMin = (km: number) => (km === 0 ? 'Aucune' : `${nombre(km)} km`);
/** « entre 50 et 150 km », « à plus de 50 km », « dans ce rayon »… */
const libelleZone = (min: number, rayon: number | null) => {
  if (rayon === null) return min > 0 ? `à plus de ${nombre(min)} km` : 'dans toute la France';
  return min > 0 ? `entre ${nombre(min)} et ${nombre(rayon)} km` : 'dans ce rayon';
};

const trainEtVelo = (t: Transport[]) => t.includes('train') && t.includes('velo') && !t.some(parLaRoute);

const CarteLocale = lazy(() => import('../carte/CarteLocale'));

function Compteur({ valeur }: { valeur: number }) {
  return <>{nombre(useCompteur(valeur))}</>;
}

/** Le départ se change d'ici : c'est l'écran où l'on revient à chaque lettre. */
function LigneDepart({ libelle }: { libelle: string }) {
  return (
    <Link viewTransition to="/depart" className="ligne-depart">
      <span className="ligne-depart__etiquette">Départ</span>{' '}
      <span className="ligne-depart__lieu">{libelle}</span>{' '}
      <span className="ligne-depart__changer">Changer</span>
    </Link>
  );
}

const PAUSE_APRES_TIRAGE_MS = 600;

type Donnees = { communes: Commune[]; gares: PointNomme[] };
type Chargement = { lettre: string; donnees?: Donnees; erreur?: true };

export function Tirage() {
  const d = useDefi();
  const lettre = d.lettreCourante();
  useEcran(lettre ? `Lettre ${lettre}` : 'Tirage');
  const etat = lettre ? d.lettres[lettre] : undefined;
  const [reglages, poserReglages] = useState<Reglages>(() => {
    if (etat) return etat.reglages;
    return d.brouillon?.lettre === lettre ? d.brouillon.reglages : d.reglagesProposes();
  });
  const setReglages = (r: Reglages) => {
    poserReglages(r);
    if (lettre) d.esquisser(lettre, r);
  };
  const [chargement, setChargement] = useState<Chargement | null>(null);
  const [essai, setEssai] = useState(0);
  const [animation, setAnimation] = useState<{ admissibles: Commune[]; total: number; tri: string; cercleKm: number | null } | null>(null);
  // Après chaque tirage, les boutons restent inertes un court instant : un double appui ne consomme pas deux relances.
  const [occupe, setOccupe] = useState(false);
  const liberation = useRef(0);
  const nomTire = useRef<HTMLHeadingElement>(null);
  const focusAttendu = useRef(false);
  useEffect(() => () => clearTimeout(liberation.current), []);
  const liberer = () => {
    clearTimeout(liberation.current);
    liberation.current = window.setTimeout(() => setOccupe(false), PAUSE_APRES_TIRAGE_MS);
  };
  const codeTire = etat?.commune?.code;
  useEffect(() => {
    // Le formulaire qui portait le focus disparaît au tirage : on le pose sur le nom de la commune.
    if (!focusAttendu.current || !codeTire || animation) return;
    focusAttendu.current = false;
    nomTire.current?.focus();
  }, [codeTire, animation]);

  useEffect(() => {
    if (!lettre) return;
    let actif = true;
    Promise.all([chargerCommunes(lettre), chargerGares()])
      .then(([communes, gares]) => actif && setChargement({ lettre, donnees: { communes, gares } }))
      .catch(() => actif && setChargement({ lettre, erreur: true }));
    return () => {
      actif = false;
    };
  }, [lettre, essai]);

  const depart = d.depart;
  const donnees = chargement?.lettre === lettre ? chargement.donnees ?? null : null;
  const erreur = chargement?.lettre === lettre && chargement.erreur === true;
  const reglagesActifs = etat?.commune ? etat.reglages : reglages;
  const admissibles = useMemo(() => {
    if (!donnees || !depart) return null;
    const chezToi = donnees.communes.filter((c) => estChezToi(c, depart)).map((c) => c.code);
    const exclues = [...chezToi, ...(etat?.commune ? [...etat.ecartees, etat.commune.code] : [])];
    return communesAdmissibles({ ...donnees, depart, reglages: reglagesActifs, exclues });
  }, [donnees, depart, reglagesActifs, etat]);

  if (!depart) return <Navigate to="/depart" replace />;
  if (!lettre) return <Navigate to="/alphabet" replace />;

  function lancer() {
    if (occupe || !admissibles || admissibles.communes.length === 0 || !lettre) return;
    setOccupe(true);
    focusAttendu.current = true;
    const tiree = tirer(admissibles.communes);
    prechargerFiche(tiree);
    compterEvenement(`Tirage : ${tiree.nom} (${tiree.dep})`);
    const instantane = {
      admissibles: admissibles.communes, cercleKm: admissibles.rayonEffectifKm, total: donnees!.communes.length,
      tri: raisonDuTri(reglagesActifs, admissibles.minEffectifKm, admissibles.rayonEffectifKm),
    };
    if (etat?.commune) d.relancer(lettre, tiree, admissibles.rayonEffectifKm);
    else d.enregistrerTirage(lettre, tiree, reglages, admissibles.rayonEffectifKm);
    if (animationsReduites()) liberer();
    else setAnimation(instantane);
  }

  // Train et vélo sans voiture : c'est la gare d'arrivée qui compte, on dit laquelle et à quelle distance.
  const gare = etat?.commune && donnees && trainEtVelo(etat.reglages.transports) ? plusProche(etat.commune, donnees.gares) : null;
  const rang = LETTRES.indexOf(lettre) + 1;
  const tiree = etat?.commune ?? null;
  const elargi = admissibles?.elargi ?? false;

  return (
    <main className="tirage">
      <header className="tirage__entete" inert={animation !== null}>
        <Link viewTransition to="/alphabet" className="tirage__retour">Mon alphabet</Link>
        <span className="surtitre">Lettre {rang} sur 26</span>
      </header>

      <div className="tirage__carte" inert={animation !== null}>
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

      <section className="tirage__panneau" inert={animation !== null}>
        <h1 className="visuellement-cache">Lettre {lettre}</h1>
        {tiree ? (
          <div role="status" className="resultat" key={tiree.code}>
            <p className="surtitre">Ta commune en {lettre}</p>
            <h2 className="resultat__nom" tabIndex={-1} ref={nomTire}><Lettres texte={tiree.nom} delaiMs={150} /></h2>
            <p className="resultat__infos">
              {nomDepartement(tiree.dep)} ({tiree.dep}) · <Compteur valeur={Math.round(distanceKm(depart, tiree))} /> km de {depart.libelle} · <Compteur valeur={tiree.pop} /> habitants
            </p>
            {etat!.rayonEffectifKm !== etat!.reglages.rayonKm && (
              <p className="note">Rayon élargi à {libelleRayon(etat!.rayonEffectifKm).toLowerCase()} pour cette lettre : pas assez de communes en {lettre} plus près.</p>
            )}
            {gare && (
              <p className="note">
                {gare.km <= GARE_VELO_MAX_KM
                  ? `Gare d’arrivée : ${gare.nom}, à ${nombre(Math.round(gare.km))} km. Tu finis à vélo.`
                  : 'Pas de gare à portée : tout le trajet se fait à vélo.'}
              </p>
            )}
            <div className="resultat__actions">
              <Link viewTransition className="bouton" to={`/fiche/${tiree.code}`}>Découvrir la fiche</Link>
              {admissibles && peutRelancer(etat!.relances, admissibles.communes.length) && (
                <button type="button" className="bouton bouton--discret" onClick={lancer} disabled={occupe}>
                  Relancer (reste {RELANCES_MAX - etat!.relances})
                </button>
              )}
            </div>
            <LigneDepart libelle={depart.libelle} />
          </div>
        ) : (
          <form className="reglages" onSubmit={(e) => { e.preventDefault(); lancer(); }}>
            <LigneDepart libelle={depart.libelle} />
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

            <div className="reglages__champ">
              <label htmlFor="distance-min">Distance minimale</label>
              <output htmlFor="distance-min" className="reglages__valeur reglages__valeur--petite">{libelleMin(reglages.minKm ?? 0)}</output>
              <input
                id="distance-min" type="range" min={0} max={DISTANCES_MIN.length - 1} step={1}
                value={Math.max(0, DISTANCES_MIN.indexOf(reglages.minKm ?? 0))}
                aria-valuetext={libelleMin(reglages.minKm ?? 0)}
                onChange={(e) => setReglages({ ...reglages, minKm: DISTANCES_MIN[Number(e.target.value)] })}
              />
            </div>

            <fieldset className="reglages__groupe">
              <legend>Durée</legend>
              {DUREES.map(([valeur, libelle]) => (
                <label key={valeur} className="pastille">
                  <input type="radio" name="duree" checked={reglages.duree === valeur} onChange={() => setReglages({ ...reglages, duree: valeur, rayonKm: rayonPropose(valeur, reglages.transports) })} />
                  <span>{libelle}</span>
                </label>
              ))}
            </fieldset>

            <fieldset className="reglages__groupe reglages__groupe--quatre">
              <legend>Transport</legend>
              {TRANSPORTS.map(([valeur, libelle]) => (
                <label key={valeur} className="pastille">
                  <input
                    type="checkbox" checked={reglages.transports.includes(valeur)}
                    onChange={(e) => setReglages(changerTransports(reglages, e.target.checked ? [...reglages.transports, valeur] : reglages.transports.filter((t) => t !== valeur)))}
                  />
                  <span>{libelle}</span>
                </label>
              ))}
              {trainEtVelo(reglages.transports) && (
                <p className="note reglages__aide">
                  Train + vélo : communes jusqu’à {GARE_VELO_MAX_KM} km d’une gare, pour finir à vélo, ou à {VELO_MAX_KM} km au plus de ton départ.
                </p>
              )}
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
              {erreur && 'Impossible de charger les communes. Vérifie ta connexion.'}
              {!erreur && !admissibles && 'Chargement des communes…'}
              {admissibles && admissibles.communes.length === 0 && `Aucune commune en ${lettre} avec ces réglages. Baisse la taille minimale ou ajoute un transport.`}
              {admissibles && admissibles.communes.length > 0 && (
                <>
                  <strong><Compteur valeur={admissibles.communes.length} /> commune{admissibles.communes.length > 1 ? 's' : ''} en {lettre}</strong>
                  {elargi
                    ? ` : rayon élargi à ${libelleRayon(admissibles.rayonEffectifKm).toLowerCase()} pour cette lettre.`
                    : ` ${libelleZone(admissibles.minEffectifKm, reglages.rayonKm)}.`}
                  {admissibles.minEffectifKm < (reglages.minKm ?? 0) && (admissibles.minEffectifKm === 0
                    ? ' Distance minimale ignorée : pas assez de communes plus loin.'
                    : ` Distance minimale baissée à ${nombre(admissibles.minEffectifKm)} km pour tenir dans ton rayon.`)}
                </>
              )}
            </p>

            <div className="reglages__action">
              {erreur ? (
                <button type="button" className="bouton" onClick={() => { setChargement(null); setEssai((n) => n + 1); }}>Réessayer</button>
              ) : (
                <button type="submit" className="bouton" disabled={occupe || !admissibles || admissibles.communes.length === 0}>
                  Tirer ma commune en {lettre}
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      {animation && tiree && (
        <AnimationTirage
          lettre={lettre} depart={depart} resultat={tiree} {...animation}
          onFin={() => { liberer(); setAnimation(null); }}
        />
      )}
    </main>
  );
}
