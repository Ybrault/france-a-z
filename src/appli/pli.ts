/** iPhone Duo à demi ouvert : l'écran se partage en deux pages de part et d'autre du pli. La mise en page est dans pli.css. */
export type Pli = { actif: false } | { actif: true; x: number; y: number; largeur: number; hauteur: number };

export function appliquerPli(pli: Pli, racine: HTMLElement = document.documentElement): void {
  if (!pli.actif) {
    delete racine.dataset.pli;
    racine.style.removeProperty('--pli-debut');
    racine.style.removeProperty('--pli-fin');
    return;
  }
  // Pli vertical : on tient un livre. Pli horizontal : l'appareil est posé, moitié haute relevée.
  const livre = pli.hauteur >= pli.largeur;
  racine.dataset.pli = livre ? 'livre' : 'table';
  const [debut, epaisseur] = livre ? [pli.x, pli.largeur] : [pli.y, pli.hauteur];
  racine.style.setProperty('--pli-debut', `${debut}px`);
  racine.style.setProperty('--pli-fin', `${debut + epaisseur}px`);
}

export async function suivrePli(): Promise<void> {
  const { registerPlugin } = await import('@capacitor/core');
  const natif = registerPlugin<{ etat(): Promise<Pli>; addListener(e: 'pli', f: (p: Pli) => void): Promise<unknown> }>('Pli');
  await natif.addListener('pli', (p) => appliquerPli(p));
  appliquerPli(await natif.etat());
}
