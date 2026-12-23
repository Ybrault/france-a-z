import { Component, type ReactNode } from 'react';

/** Un écran qui plante (ou un morceau du site introuvable après une mise à jour) ne laisse pas une page blanche. */
export class LimiteErreur extends Component<{ children: ReactNode }, { erreur: boolean }> {
  state = { erreur: false };

  static getDerivedStateFromError() {
    return { erreur: true };
  }

  render() {
    if (!this.state.erreur) return this.props.children;
    return (
      <main className="page page--attente secours" role="alert">
        <p className="surtitre">Détour imprévu</p>
        <h1>Quelque chose a coincé</h1>
        <p>L’écran n’a pas pu s’afficher. Ton alphabet est intact : recharge la page pour reprendre.</p>
        <button type="button" className="bouton" onClick={() => window.location.reload()}>Recharger la page</button>
      </main>
    );
  }
}
