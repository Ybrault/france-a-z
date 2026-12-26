import { QUESTIONS } from '../donnees/questions';
import { BoutonAlphabet } from '../ui/BoutonAlphabet';
import { useEcran } from '../ui/ecran';
import './mentions.css';

export function CommentCaMarche() {
  useEcran('Comment ça marche');
  return (
    <main className="mentions">
      <h1>Comment ça marche</h1>
      <p>Une idée de week-end ou de vacances tirée au sort, une lettre après l’autre, partout en France.</p>
      {QUESTIONS.map(({ q, r }) => (
        <section key={q}>
          <h2>{q}</h2>
          <p>{r}</p>
        </section>
      ))}
      <BoutonAlphabet />
    </main>
  );
}
