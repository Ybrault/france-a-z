import type { Commune, Lettre } from '../domaine/types';

/** Vrai seulement dans l'appli iOS/Android (npm run build:appli). Sur le site, tout ce code est retiré au build. */
export const enAppli = () => import.meta.env.VITE_APPLI === 'oui';

/** Les fiches pèsent trop lourd pour être embarquées : l'appli les lit sur le site, puis garde celles des communes tirées. */
export const baseFiches = () => (enAppli() ? 'https://abcdetour.fr/' : import.meta.env.BASE_URL);

const THEME_NUIT = 'sombre';

/** À appeler une fois au lancement : couleur de la barre d'état, puis fin de l'écran de lancement. */
export async function demarrer(): Promise<void> {
  if (!enAppli()) return;
  document.documentElement.classList.add('appli');
  void import('./pli').then((m) => m.suivrePli()).catch(() => undefined); // absent d'une appli plus ancienne : sans effet
  const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([import('@capacitor/status-bar'), import('@capacitor/splash-screen')]);
  const accorder = () => {
    // L'animation du tirage est toujours sur fond nuit, même en thème clair.
    const nuit = document.documentElement.dataset.theme === THEME_NUIT || document.querySelector('.animation') !== null;
    void StatusBar.setStyle({ style: nuit ? Style.Dark : Style.Light }).catch(() => undefined);
  };
  accorder();
  new MutationObserver(accorder).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('faz:animation', () => requestAnimationFrame(accorder));
  await SplashScreen.hide().catch(() => undefined);
}

/** La punaise touche la carte. */
export function secousse(): void {
  if (!enAppli()) {
    navigator.vibrate?.([30, 40, 15]);
    return;
  }
  void import('@capacitor/haptics')
    .then(({ Haptics, ImpactStyle }) => Haptics.impact({ style: ImpactStyle.Heavy }))
    .catch(() => undefined);
}

export const textePartage = (lettre: Lettre, commune: Pick<Commune, 'nom'>, departement: string) =>
  `Ma lettre ${lettre} : ${commune.nom} (${departement}). Et toi, où le hasard t’emmène ?`;

const LIEN_PARTAGE = 'https://abcdetour.fr';

/** Feuille de partage du téléphone. Sur un ordinateur qui n'en a pas, le message est copié : l'appelant doit alors le dire. */
export async function partager(texte: string): Promise<'ouvert' | 'copie' | 'echec'> {
  if (!enAppli()) {
    const contenu = { text: texte, url: LIEN_PARTAGE };
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(contenu);
        return 'ouvert';
      } catch (e) {
        if ((e as Error).name === 'AbortError') return 'ouvert'; // refermée sans choisir : rien à dire
      }
    }
    try {
      await navigator.clipboard.writeText(`${texte} ${LIEN_PARTAGE}`);
      return 'copie';
    } catch {
      return 'echec';
    }
  }
  const { Share } = await import('@capacitor/share');
  // Fermer la feuille de partage sans choisir est signalé comme une erreur : rien à dire.
  await Share.share({ text: texte, url: LIEN_PARTAGE }).catch(() => undefined);
  return 'ouvert';
}

/** Position : l'autorisation est demandée au nom de l'appli, pas d'une page web. */
export async function position(): Promise<{ lat: number; lon: number }> {
  const options = { timeout: 10000, maximumAge: 600000 };
  const { coords } = enAppli()
    ? await (await import('@capacitor/geolocation')).Geolocation.getCurrentPosition(options)
    : await new Promise<GeolocationPosition>((ok, ko) => navigator.geolocation.getCurrentPosition(ok, ko, options));
  return { lat: coords.latitude, lon: coords.longitude };
}
