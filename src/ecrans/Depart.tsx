import { useEffect, useId, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { enAppli, position } from '../appli/natif';
import { CarteFrance } from '../carte/CarteFrance';
import { useDefi } from '../domaine/defi';
import { chercherAdresse, enMetropole, type Lieu } from '../donnees/adresse';
import './depart.css';
import { useEcran } from '../ui/ecran';

export function Depart() {
  useEcran('Point de départ', false);
  const definirDepart = useDefi((d) => d.definirDepart);
  const actuel = useDefi((d) => d.depart);
  const commence = useDefi((d) => Object.keys(d.lettres).length > 0);
  const aller = useNavigate();
  const depuis = (useLocation().state as { depuis?: string } | null)?.depuis;
  const id = useId();
  const [saisie, setSaisie] = useState('');
  const [resultats, setResultats] = useState<{ pour: string; lieux: Lieu[] } | null>(null);
  const [actif, setActif] = useState(-1);
  const [alerte, setAlerte] = useState('');
  const [localisation, setLocalisation] = useState(false);

  useEffect(() => {
    const texte = saisie.trim();
    if (texte.length < 3) return;
    const controle = new AbortController();
    const minuterie = window.setTimeout(() => {
      chercherAdresse(texte, controle.signal).then((lieux) => {
        if (controle.signal.aborted) return;
        setResultats({ pour: texte, lieux });
        setActif(-1);
      });
    }, 180);
    return () => {
      clearTimeout(minuterie);
      controle.abort();
    };
  }, [saisie]);

  const lieux = saisie.trim().length >= 3 ? resultats?.lieux ?? [] : [];
  // Pendant qu'une recherche est en cours, la liste affichée répond encore à l'ancienne saisie : Entrée ne la valide pas.
  const aJour = resultats?.pour === saisie.trim();
  const rienTrouve = saisie.trim().length >= 3 && resultats?.pour === saisie.trim() && lieux.length === 0;

  /** Vers le tirage, sans laisser cet écran derrière soi : « retour » ne doit pas y ramener. */
  function continuer() {
    if (depuis === '/tirage') aller(-1);
    else aller('/tirage', { viewTransition: true, replace: true });
  }

  function choisir(lieu: Lieu) {
    definirDepart(lieu);
    continuer();
  }

  function localiser() {
    setAlerte('');
    if (!enAppli() && !navigator.geolocation) {
      setAlerte('Ton appareil ne donne pas sa position. Saisis ta ville ci-dessus.');
      return;
    }
    setLocalisation(true);
    position().then(
      (point) => {
        setLocalisation(false);
        if (!enMetropole(point)) {
          setAlerte('Ta position est hors de France métropolitaine. Saisis une ville de départ en métropole ou en Corse.');
          return;
        }
        choisir({ ...point, libelle: 'ma position' });
      },
      () => {
        setLocalisation(false);
        setAlerte('Impossible d’obtenir ta position. Saisis ta ville ci-dessus.');
      },
    );
  }

  return (
    <main className="page depart cascade">
      <p className="surtitre">{commence || actuel ? 'Point de départ' : 'Étape 1'}</p>
      <h1>D’où pars-tu ?</h1>
      <p className="depart__intro">Les distances sont calculées à vol d’oiseau depuis ce point. Il est gardé d’une lettre à l’autre, et se change dans le menu.</p>

      {actuel && (
        <div className="depart__actuel">
          <p>Départ actuel <strong>{actuel.libelle}</strong></p>
          <button type="button" className="bouton" onClick={continuer}>Garder ce départ</button>
        </div>
      )}

      <div className="depart__recherche">
        <label htmlFor={id} className="visuellement-cache">Ville ou adresse de départ</label>
        <input
          id={id} role="combobox" type="search" autoComplete="off" autoFocus={!enAppli()} enterKeyHint="search"
          placeholder="Nantes, 12 rue de la Paix…"
          aria-expanded={lieux.length > 0} aria-controls={`${id}-liste`} aria-autocomplete="list"
          aria-activedescendant={actif >= 0 ? `${id}-${actif}` : undefined}
          value={saisie}
          onChange={(e) => { setSaisie(e.target.value); setActif(-1); }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActif((a) => Math.min(lieux.length - 1, a + 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActif((a) => Math.max(0, a - 1)); }
            if (e.key === 'Enter' && aJour && lieux.length > 0) { e.preventDefault(); choisir(lieux[Math.max(0, actif)]); }
          }}
        />
        <ul id={`${id}-liste`} role="listbox" aria-label="Suggestions" className="depart__liste">
          {lieux.map((l, i) => (
            <li key={`${l.libelle}-${l.lat}`} id={`${id}-${i}`} role="option" aria-selected={i === actif} onClick={() => choisir(l)}>
              {l.libelle}
            </li>
          ))}
        </ul>
        {rienTrouve && <p className="note">Aucun résultat. Essaie le nom d’une commune.</p>}
      </div>

      <button type="button" className="bouton bouton--discret" onClick={localiser} disabled={localisation}>
        Utiliser ma position
      </button>
      {alerte && <p role="alert" className="depart__alerte">{alerte}</p>}

      <CarteFrance depart={actuel} className="depart__carte" />
    </main>
  );
}
