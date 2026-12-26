import { Link } from 'react-router-dom';
import { useDefi } from '../domaine/defi';

/** Bouton principal, le même partout : commencer, reprendre là où on en est, ou revoir l'alphabet terminé. */
export function BoutonAlphabet() {
  const depart = useDefi((d) => d.depart);
  const courante = useDefi((d) => d.lettreCourante());
  const commence = useDefi((d) => Object.keys(d.lettres).length > 0);
  if (!courante) return <Link viewTransition className="bouton" to="/alphabet">Voir mon alphabet</Link>;
  if (commence) return <Link viewTransition className="bouton" to="/tirage">Reprendre à la lettre {courante}</Link>;
  return <Link viewTransition className="bouton" to={depart ? '/tirage' : '/depart'}>Commencer mon alphabet</Link>;
}
