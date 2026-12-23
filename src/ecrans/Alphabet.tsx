import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { CarteFrance } from '../carte/CarteFrance';
import { useDefi } from '../domaine/defi';
import { LETTRES } from '../domaine/types';
import './alphabet.css';

export function Alphabet() {
  const lettres = useDefi((d) => d.lettres);
  const depart = useDefi((d) => d.depart);
  const courante = useDefi((d) => d.lettreCourante());
  const reinitialiser = useDefi((d) => d.reinitialiser);
  const [confirmation, setConfirmation] = useState(false);

  const faites = LETTRES.filter((l) => lettres[l]?.faite).length;
  const punaises = LETTRES.flatMap((l) => {
    const c = lettres[l]?.commune;
    return c ? [{ lat: c.lat, lon: c.lon, libelle: `${c.nom} (${l})` }] : [];
  });
  const termine = courante === null;

  return (
    <main className="alphabet">
      <header className="alphabet__entete cascade">
        <Link viewTransition to="/" className="alphabet__retour">Accueil</Link>
        <p className="surtitre">{termine ? 'Bravo' : 'Mon alphabet'}</p>
        <h1>{termine ? 'Alphabet terminé : 26 lettres, 26 communes' : 'Ton tour de France, lettre par lettre'}</h1>
        <p className="alphabet__compte">{faites} lettre{faites > 1 ? 's' : ''} sur 26</p>
        <div className="alphabet__jauge" role="progressbar" aria-valuemin={0} aria-valuemax={26} aria-valuenow={faites} aria-label="Progression">
          <span style={{ width: `${(faites / 26) * 100}%` }} />
        </div>
      </header>

      <div className="alphabet__carte">
        <CarteFrance depart={depart} punaises={punaises} />
      </div>

      <ol className="alphabet__grille" aria-label="Les 26 lettres">
        {LETTRES.map((l, i) => {
          const e = lettres[l];
          const style = { '--i': i } as CSSProperties;
          if (e?.faite && e.commune) {
            return (
              <li key={l} style={style}>
                <Link viewTransition to={`/fiche/${e.commune.code}`} className="case case--faite">
                  <span className="case__lettre">{l}</span>
                  <span className="case__nom">{e.commune.nom}</span>
                  <span className="visuellement-cache">, faite</span>
                </Link>
              </li>
            );
          }
          if (l === courante) {
            return (
              <li key={l} style={style}>
                <Link viewTransition to="/tirage" className="case case--courante" aria-current="step">
                  <span className="case__lettre">{l}</span>
                  <span className="case__nom">{e?.commune ? e.commune.nom : 'À tirer'}</span>
                  <span className="visuellement-cache">{e?.commune ? ', en cours' : ', à tirer'}</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={l} style={style}>
              <span className="case case--verrou">
                <span className="case__lettre">{l}</span>
                <span className="visuellement-cache">, à venir</span>
              </span>
            </li>
          );
        })}
      </ol>

      <footer className="alphabet__pied">
        <Link viewTransition to="/depart" className="bouton bouton--discret">Changer mon point de départ{depart ? ` (${depart.libelle})` : ''}</Link>
        {confirmation ? (
          <div className="alphabet__confirmation" role="alertdialog" aria-label="Tout effacer ?">
            <p>Toutes tes lettres et tes tirages seront effacés. C’est définitif.</p>
            <button type="button" className="bouton" onClick={() => { reinitialiser(); setConfirmation(false); }}>Oui, tout effacer</button>
            <button type="button" className="bouton bouton--discret" onClick={() => setConfirmation(false)}>Annuler</button>
          </div>
        ) : (
          <button type="button" className="alphabet__raz" onClick={() => setConfirmation(true)}>Recommencer à zéro</button>
        )}
      </footer>
    </main>
  );
}
