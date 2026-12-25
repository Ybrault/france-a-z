import type { ReactElement } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { PageCommune, PageCommunes } from './communes/PageCommune';
import { adresse, aLaCommune, choisir, slug, voisines } from './communes/public';
import type { Commune } from './domaine/types';
import type { PointNomme } from './donnees/charger';
import { officesDe, type FichierOffices } from './donnees/offices';
import { QUESTIONS } from './donnees/questions';
import { Accueil } from './ecrans/Accueil';
import { CommentCaMarche } from './ecrans/CommentCaMarche';
import { Confidentialite } from './ecrans/Confidentialite';
import { Mentions } from './ecrans/Mentions';
import { nomDepartement, plusProche } from './ecrans/Rubriques';
import { deplier, type FichierFiches } from './fiche/pretes';
import { PiedDePage } from './ui/PiedDePage';

/**
 * Pages écrites en HTML au moment du build (scripts/prerendre.ts), pour les moteurs et les IA qui n'exécutent pas le JavaScript.
 * `ecran` absent : page à outils, servie vide mais avec son titre et le bon statut.
 */
export type PageStatique = { chemin: string; fichier: string; titre: string; description: string; ecran?: ReactElement; donnees?: object; image?: string; autonome?: boolean; planDuSite: boolean };

const SITE = 'https://abcdetour.fr';
const ACCROCHE = 'Découvre la France de A à Z : une commune tirée au sort pour chaque lettre. Lieux à voir, où manger, où dormir : une idée de week-end gratuite et sans compte.';

export const PAGES: PageStatique[] = [
  {
    chemin: '/', fichier: 'index.html', titre: 'ABCDétour · visiter la France de A à Z au hasard', description: ACCROCHE, ecran: <Accueil />, planDuSite: true,
    donnees: {
      '@context': 'https://schema.org', '@type': 'WebApplication', name: 'ABCDétour', alternateName: ['abcdetour', 'Abécédétour', 'La France de A à Z'], url: `${SITE}/`, description: ACCROCHE,
      applicationCategory: 'TravelApplication', operatingSystem: 'Tout navigateur web', inLanguage: 'fr', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    },
  },
  {
    chemin: '/comment-ca-marche', fichier: 'comment-ca-marche.html', titre: 'Comment ça marche · ABCDétour', ecran: <CommentCaMarche />, planDuSite: true,
    description: 'Tirage au sort d’une commune par lettre, rayon, transport, relances : tout savoir sur ABCDétour pour visiter la France de A à Z.',
    donnees: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: QUESTIONS.map(({ q, r }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
  },
  { chemin: '/mentions', fichier: 'mentions.html', titre: 'Mentions et sources · ABCDétour', description: 'Sources des données, vie privée et informations sur ABCDétour.', ecran: <Mentions />, planDuSite: true },
  { chemin: '/confidentialite', fichier: 'confidentialite.html', titre: 'Confidentialité et aide · ABCDétour', description: 'Données gardées sur ton appareil, autorisations, services contactés et assistance pour le site et l’application ABCDétour.', ecran: <Confidentialite />, planDuSite: true },
  { chemin: '/depart', fichier: 'depart.html', titre: 'D’où pars-tu ? · ABCDétour', description: 'Choisis ton point de départ et tire au sort ta première commune en A.', planDuSite: true },
  { chemin: '/tirage', fichier: 'tirage.html', titre: 'Tirage · ABCDétour', description: ACCROCHE, planDuSite: false },
  { chemin: '/alphabet', fichier: 'alphabet.html', titre: 'Mon alphabet · ABCDétour', description: ACCROCHE, planDuSite: false },
];

const echapper = (t: string) => t.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

export function rendre(modele: string, page: PageStatique): string {
  const url = SITE + page.chemin;
  const titre = echapper(page.titre);
  const description = echapper(page.description);
  const tetes = [
    `<link rel="canonical" href="${url}" />`,
    ...(page.planDuSite ? [] : ['<meta name="robots" content="noindex" />']),
    '<meta property="og:type" content="website" />', '<meta property="og:locale" content="fr_FR" />',
    `<meta property="og:url" content="${url}" />`, `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${echapper(page.image ?? `${SITE}/icones/partage.jpg`)}" />`,
    ...(page.image ? [] : ['<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />']),
    '<meta name="twitter:card" content="summary_large_image" />',
    // Bloc de données, jamais exécuté : autorisé par la CSP. « < » échappé pour ne pas pouvoir fermer la balise.
    ...(page.donnees ? [`<script type="application/ld+json">${JSON.stringify(page.donnees).replaceAll('<', '\\u003c')}</script>`] : []),
  ].join('\n    ');
  const corps = page.autonome ? renderToStaticMarkup(page.ecran) : page.ecran ? renderToString(<StaticRouter location={page.chemin}>{page.ecran}<PiedDePage /></StaticRouter>)
    .replace(/<!--\$!-->[\s\S]*?<!--\/\$-->/g, '') : ''; // la carte, chargée à la demande, n'a pas de version écrite
  return modele
    .replace(/<title>.*?<\/title>/, () => `<title>${titre}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${description}" />`)
    .replace(/<meta property="og:title"[^>]*>/, () => `<meta property="og:title" content="${titre}" />`)
    .replace('</head>', () => `  ${tetes}\n  </head>`)
    .replace('<div id="root"></div>', () => (corps ? `<div id="root"${page.autonome ? '' : ' data-prerendu'}>${corps}</div>` : '<div id="root"></div>'));
}

/** Pages publiques des communes les mieux remplies, et leur liste de A à Z. */
export function pagesCommunes(communes: Commune[], fichiers: FichierFiches[], gares: PointNomme[], offices: Map<string, FichierOffices> = new Map(), max?: number): PageStatique[] {
  const fiches = new Map(fichiers.flatMap((f) => Object.entries(f.f)));
  const dates = new Map(fichiers.flatMap((f) => Object.keys(f.f).map((code) => [code, f.v] as const)));
  const retenues = choisir(communes, fiches, max);
  if (retenues.length === 0) return [];
  const liste: PageStatique = {
    chemin: '/communes', fichier: 'communes.html', titre: 'Que visiter en France ? Communes de A à Z · ABCDétour', autonome: true, planDuSite: true, ecran: <PageCommunes communes={retenues} />,
    description: 'Des communes de France classées de A à Z, avec les lieux à voir, où manger et où dormir. Trouve ta prochaine idée de week-end.',
  };
  return [liste, ...retenues.map((c): PageStatique => {
    const fiche = deplier(c.code, fiches.get(c.code)!, dates.get(c.code)!);
    const departement = nomDepartement(c.dep);
    const aVoir = fiche.aFaire.slice(0, 3).map((a) => a.titre).join(', ');
    return {
      chemin: adresse(c), fichier: `commune/${slug(c)}.html`, autonome: true, planDuSite: true, image: fiche.image?.url,
      titre: `Que faire ${aLaCommune(c.nom)} (${departement}) ? · ABCDétour`,
      description: `${c.nom}, ${departement} : ${aVoir}… Lieux à voir, où manger, où dormir et comment venir.`,
      ecran: <PageCommune commune={c} fiche={fiche} acces={{ gare: plusProche(c, gares) }} offices={offices.has(c.dep) ? officesDe(c.code, offices.get(c.dep)!) : []} proches={voisines(c, retenues, 5)} />,
      donnees: {
        '@context': 'https://schema.org', '@type': 'TouristDestination', name: c.nom, url: SITE + adresse(c), ...(fiche.image ? { image: fiche.image.url } : {}),
        geo: { '@type': 'GeoCoordinates', latitude: c.lat, longitude: c.lon }, containedInPlace: { '@type': 'AdministrativeArea', name: departement },
        includesAttraction: fiche.aFaire.map((a) => ({ '@type': 'TouristAttraction', name: a.titre })),
      },
    };
  })];
}

export const planDuSite = (pages = PAGES) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => p.planDuSite).map((p) => `  <url><loc>${SITE}${p.chemin}</loc></url>`).join('\n')}\n</urlset>\n`;
