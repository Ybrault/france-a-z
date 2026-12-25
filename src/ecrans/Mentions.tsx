import { Link } from 'react-router-dom';
import './mentions.css';
import { useEcran } from '../ui/ecran';
import { compteStats } from '../ui/compteur';

const SOURCES: { nom: string; url: string; usage: string }[] = [
  { nom: 'geo.api.gouv.fr', url: 'https://geo.api.gouv.fr/', usage: 'liste des communes, population, départements (INSEE, IGN, Licence Ouverte 2.0)' },
  { nom: 'Base Adresse Nationale', url: 'https://adresse.data.gouv.fr/', usage: 'recherche de ton point de départ (Licence Ouverte 2.0)' },
  { nom: 'SNCF Open Data', url: 'https://ressources.data.sncf.com/', usage: 'gares de voyageurs' },
  { nom: 'Wikipédia', url: 'https://fr.wikipedia.org/', usage: 'présentation des communes (CC BY-SA 4.0)' },
  { nom: 'Wikidata', url: 'https://www.wikidata.org/', usage: 'personnalités, tournages, jumelages et chiffres clés (CC0)' },
  { nom: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', usage: 'lieux à voir, restaurants, hébergements (© les contributeurs d’OpenStreetMap, ODbL)' },
  { nom: 'DATAtourisme', url: 'https://www.datatourisme.fr/', usage: 'coordonnées des offices de tourisme (Licence Ouverte 2.0)' },
  { nom: 'OpenFreeMap', url: 'https://openfreemap.org/', usage: 'fond de carte détaillé (OpenMapTiles, données OpenStreetMap)' },
];

export function Mentions() {
  useEcran('Mentions et sources');
  return (
    <main className="mentions">
      <Link viewTransition to="/" className="mentions__retour">Accueil</Link>
      <p className="surtitre">ABCDétour</p>
      <h1>Mentions et sources</h1>

      <section aria-labelledby="m-sources">
        <h2 id="m-sources">D’où viennent les informations</h2>
        <p>Tout repose sur des données ouvertes. Aucun fait n’est inventé : quand une source ne répond pas, la fiche le dit.</p>
        <ul className="mentions__sources">
          {SOURCES.map((s) => (
            <li key={s.nom}>
              <a href={s.url} target="_blank" rel="noreferrer noopener">{s.nom}</a>
              <span> : {s.usage}</span>
            </li>
          ))}
        </ul>
        <p>Les adresses et horaires peuvent avoir changé : vérifie avant de te déplacer.</p>
      </section>

      <section aria-labelledby="m-donnees">
        <h2 id="m-donnees">Tes données</h2>
        <ul>
          <li>Ton point de départ, tes réglages et tes tirages : tout reste sur ton appareil, dans le stockage du navigateur. Rien n’est envoyé à un serveur du site.</li>
          <li>Aucun cookie, aucun compte, aucune publicité.</li>
          {compteStats() ? (
            <li>
              Mesure d’audience anonyme avec <a href="https://www.goatcounter.com/" target="_blank" rel="noreferrer noopener">GoatCounter</a>, sans cookie : écrans vus, communes tirées, lettres
              faites, site de provenance et largeur de l’écran. Ton point de départ n’est jamais transmis. Rien n’est compté si ton navigateur demande à ne pas être suivi.
            </li>
          ) : (
            <li>Aucun outil de mesure d’audience.</li>
          )}
          <li>Ta position n’est demandée que si tu appuies sur « Utiliser ma position », et sert seulement à fixer ton point de départ.</li>
          <li>Les fiches sont préparées à l’avance et servies avec le site. Pour les suggestions d’adresse, les photos, la carte et les rares fiches non préparées, ton navigateur interroge directement les services cités plus haut : ils voient ton adresse IP et ta recherche, comme tout site que tu visites.</li>
          <li>Pour tout effacer : « Recommencer à zéro » dans <Link viewTransition to="/alphabet">Mon alphabet</Link>, ou vide les données du site dans ton navigateur.</li>
        </ul>
      </section>

      <section aria-labelledby="m-site">
        <h2 id="m-site">Le site</h2>
        <p>ABCDétour est un site personnel, non commercial. Hébergement : GitHub Pages, GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.</p>
        <p>
          Le code est public : <a href="https://github.com/Ybrault/france-a-z" target="_blank" rel="noreferrer noopener">dépôt sur GitHub</a>. Une erreur dans une
          fiche ? Signale-la en y ouvrant un ticket.
        </p>
      </section>
    </main>
  );
}

export function Introuvable() {
  useEcran('Page introuvable');
  return (
    <main className="mentions">
      <p className="surtitre">Détour imprévu</p>
      <h1>Page introuvable</h1>
      <p>Cette adresse ne mène nulle part. Même le hasard a ses limites.</p>
      <Link viewTransition className="bouton" to="/">Retour à l’accueil</Link>
    </main>
  );
}
