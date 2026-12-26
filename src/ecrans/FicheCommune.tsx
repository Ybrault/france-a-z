import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { enAppli, partager, textePartage } from '../appli/natif';
import { Sommaire } from '../appli/Sommaire';
import { useDefi } from '../domaine/defi';
import { distanceKm } from '../domaine/geo';
import { LETTRES } from '../domaine/types';
import { chargerGares, chargerOffices } from '../donnees/charger';
import { sourceFiches } from '../fiche/source';
import type { Office } from '../donnees/offices';
import type { Fiche } from '../fiche/types';
import { compterEvenement } from '../ui/compteur';
import { Lettres } from '../ui/Lettres';
import './fiche.css';
import { useEcran } from '../ui/ecran';
import { nombre, nomDepartement, plusProche, RubriquesFiche, type Acces } from './Rubriques';


export function FicheCommune() {
  const { code } = useParams();
  const aller = useNavigate();
  const depart = useDefi((d) => d.depart);
  const lettres = useDefi((d) => d.lettres);
  const courante = useDefi((d) => d.lettreCourante());
  const marquerFaite = useDefi((d) => d.marquerFaite);
  const annulerFaite = useDefi((d) => d.annulerFaite);
  const lettre = LETTRES.find((l) => lettres[l]?.commune?.code === code);
  const commune = lettre ? lettres[lettre]!.commune! : null;
  const annulable = useDefi((d) => lettre !== undefined && d.peutAnnuler(lettre));
  useEcran(commune?.nom ?? 'Fiche indisponible');

  const [resultat, setResultat] = useState<{ code: string; fiche: Fiche } | null>(null);
  const [essai, setEssai] = useState(0);
  const [imageCassee, setImageCassee] = useState<string | null>(null);
  const [trajet, setTrajet] = useState<(Acces & { code: string }) | null>(null);
  const [accueil, setAccueil] = useState<{ code: string; offices: Office[] } | null>(null);

  useEffect(() => {
    if (!commune) return;
    let actif = true;
    sourceFiches.obtenir(commune).then((fiche) => actif && setResultat({ code: commune.code, fiche }));
    chargerGares()
      .then((gares) => actif && setTrajet({ code: commune.code, gare: plusProche(commune, gares) }))
      .catch(() => undefined);
    chargerOffices(commune).then((offices) => actif && setAccueil({ code: commune.code, offices })).catch(() => undefined);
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
  const acces = trajet?.code === commune.code ? trajet : null;
  const aFaire = lettre === courante && !lettres[lettre]!.faite;

  return (
    <main className="fiche">
      <header className={`fiche__entete${image ? ' fiche__entete--image' : ''}${aFaire ? ' fiche__entete--avec-action' : ''}`}>
        {image && <img src={image.url} alt="" className="fiche__image" onError={() => setImageCassee(image.url)} />}
        <div className="fiche__titre">
          <Link viewTransition to="/alphabet" className="fiche__retour">Mon alphabet</Link>
          <p className="fiche__lettre" aria-hidden="true">{lettre}</p>
          <h1><Lettres texte={commune.nom} /></h1>
          <p className="fiche__infos">
            {nomDepartement(commune.dep)} ({commune.dep}) · {nombre(commune.pop)} habitants
            {depart && <> · {nombre(Math.round(distanceKm(depart, commune)))} km de {depart.libelle}</>}
          </p>
          {enAppli() && (
            <button type="button" className="bouton bouton--discret fiche__partager" onClick={() => void partager(textePartage(lettre, commune, nomDepartement(commune.dep)))}>
              Partager
            </button>
          )}
          {fiche && <Sommaire cle={`${commune.code}-${essai}`} />}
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

            <RubriquesFiche fiche={fiche} commune={commune} acces={acces} offices={accueil?.code === commune.code ? accueil.offices : []} />
          </div>
        )}
      </div>

      {annulable && (
        <p className="fiche__annuler">
          Lettre {lettre} cochée.{' '}
          <button type="button" onClick={() => annulerFaite(lettre)}>Je ne l’ai pas encore faite</button>
        </p>
      )}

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
