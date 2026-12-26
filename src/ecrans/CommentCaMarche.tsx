import { Link } from 'react-router-dom';
import { useDefi } from '../domaine/defi';
import { QUESTIONS } from '../donnees/questions';
import { useEcran } from '../ui/ecran';
import './mentions.css';

export function CommentCaMarche() {
  useEcran('Comment ça marche');
  const depart = useDefi((d) => d.depart);
  return (
    <main className="mentions">
      <Link viewTransition to="/" className="mentions__retour">Accueil</Link>
      <p className="surtitre">ABCDétour</p>
      <h1>Comment ça marche</h1>
      <p>Une idée de week-end ou de vacances tirée au sort, une lettre après l’autre, partout en France.</p>
      {QUESTIONS.map(({ q, r }) => (
        <section key={q}>
          <h2>{q}</h2>
          <p>{r}</p>
        </section>
      ))}
      <Link viewTransition className="bouton" to={depart ? '/tirage' : '/depart'}>Commencer mon alphabet</Link>
    </main>
  );
}
