import { Link } from 'react-router-dom';
import './mentions.css';
import { useEcran } from '../ui/ecran';

const TICKETS = 'https://github.com/Ybrault/france-a-z/issues';

/** Même texte sur le site et dans l'appli : c'est l'adresse donnée à l'App Store pour la confidentialité et l'assistance. */
export function Confidentialite() {
  useEcran('Confidentialité et aide');
  return (
    <main className="mentions">
      <Link viewTransition to="/" className="mentions__retour">Accueil</Link>
      <p className="surtitre">ABCDétour</p>
      <h1>Confidentialité et aide</h1>
      <p>Pour le site abcdetour.fr et l’application ABCDétour. Mise à jour : 24 décembre 2026.</p>

      <section aria-labelledby="c-garde">
        <h2 id="c-garde">Ce qui reste sur ton appareil</h2>
        <p>Ton point de départ, tes réglages, tes communes et ton avancement. Il n’y a ni compte, ni publicité, ni cookie, et nous ne recevons rien de tout cela.</p>
      </section>

      <section aria-labelledby="c-autorisations">
        <h2 id="c-autorisations">Les autorisations</h2>
        <ul>
          <li>Position : demandée seulement si tu appuies sur « Utiliser ma position ». Elle fixe ton point de départ et ne quitte pas ton appareil. Tu peux saisir une ville à la place.</li>
          <li>Notifications, dans l’application : seulement si tu actives le rappel du jeudi soir, dans le menu. Il est programmé sur ton appareil, sans passer par un serveur.</li>
        </ul>
      </section>

      <section aria-labelledby="c-services">
        <h2 id="c-services">Les services contactés</h2>
        <p>Pour afficher une fiche, ton appareil interroge directement certains services. Comme pour toute page web, ils voient ton adresse IP et ce qui est demandé.</p>
        <ul>
          <li>GitHub Pages : hébergement du site et des fiches.</li>
          <li>Base Adresse Nationale : la ville ou l’adresse que tu tapes, pour te proposer des suggestions.</li>
          <li>Wikimedia : photos, et textes des rares fiches non préparées.</li>
          <li>OpenFreeMap et OpenStreetMap : fond de carte et lieux.</li>
        </ul>
      </section>

      <section aria-labelledby="c-mesure">
        <h2 id="c-mesure">Mesure d’audience</h2>
        <p>
          Dans l’application : aucune. Sur le site : comptage anonyme avec <a href="https://www.goatcounter.com/" target="_blank" rel="noreferrer noopener">GoatCounter</a>, sans cookie,
          et rien n’est compté si ton navigateur demande à ne pas être suivi.
        </p>
      </section>

      <section aria-labelledby="c-effacer">
        <h2 id="c-effacer">Tout effacer</h2>
        <p>Appuie sur « Recommencer à zéro » dans <Link viewTransition to="/alphabet">Mon alphabet</Link>. Supprimer l’application efface aussi tout.</p>
      </section>

      <section aria-labelledby="c-aide">
        <h2 id="c-aide">Aide et contact</h2>
        <ul>
          <li>Les réponses aux questions courantes sont dans <Link viewTransition to="/comment-ca-marche">Comment ça marche</Link>.</li>
          <li>La position ne marche pas ? Autorise-la dans les réglages de ton téléphone, ou saisis ta ville.</li>
          <li>Une erreur, une question, une demande sur tes données ? <a href={TICKETS} target="_blank" rel="noreferrer noopener">Écris-nous sur GitHub</a>.</li>
        </ul>
      </section>
    </main>
  );
}
