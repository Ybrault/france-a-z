import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { QUESTIONS } from './donnees/questions';
import { Accueil } from './ecrans/Accueil';
import { CommentCaMarche } from './ecrans/CommentCaMarche';
import { Mentions } from './ecrans/Mentions';
import { PiedDePage } from './ui/PiedDePage';

/**
 * Pages écrites en HTML au moment du build (scripts/prerendre.ts), pour les moteurs et les IA qui n'exécutent pas le JavaScript.
 * `ecran` absent : page à outils, servie vide mais avec son titre et le bon statut.
 */
export type PageStatique = { chemin: string; fichier: string; titre: string; description: string; ecran?: ReactElement; donnees?: object; planDuSite: boolean };

const SITE = 'https://abecedetour.fr';
const ACCROCHE = 'Une commune de France tirée au sort près de chez toi pour chaque lettre, de A à Z. Lieux à voir, où manger, où dormir : une idée de week-end gratuite et sans compte.';

export const PAGES: PageStatique[] = [
  {
    chemin: '/', fichier: 'index.html', titre: 'Abécédétour · visiter la France de A à Z au hasard', description: ACCROCHE, ecran: <Accueil />, planDuSite: true,
    donnees: {
      '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Abécédétour', alternateName: ['Abecedetour', 'La France de A à Z'], url: `${SITE}/`, description: ACCROCHE,
      applicationCategory: 'TravelApplication', operatingSystem: 'Tout navigateur web', inLanguage: 'fr', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    },
  },
  {
    chemin: '/comment-ca-marche', fichier: 'comment-ca-marche.html', titre: 'Comment ça marche · Abécédétour', ecran: <CommentCaMarche />, planDuSite: true,
    description: 'Tirage au sort d’une commune par lettre, rayon, transport, relances : tout savoir sur Abécédétour pour visiter la France de A à Z.',
    donnees: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: QUESTIONS.map(({ q, r }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
  },
  { chemin: '/mentions', fichier: 'mentions.html', titre: 'Mentions et sources · Abécédétour', description: 'Sources des données, vie privée et informations sur Abécédétour.', ecran: <Mentions />, planDuSite: true },
  { chemin: '/depart', fichier: 'depart.html', titre: 'D’où pars-tu ? · Abécédétour', description: 'Choisis ton point de départ et tire au sort ta première commune en A.', planDuSite: true },
  { chemin: '/tirage', fichier: 'tirage.html', titre: 'Tirage · Abécédétour', description: ACCROCHE, planDuSite: false },
  { chemin: '/alphabet', fichier: 'alphabet.html', titre: 'Mon alphabet · Abécédétour', description: ACCROCHE, planDuSite: false },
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
    `<meta property="og:image" content="${SITE}/icones/partage.jpg" />`, '<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    // Bloc de données, jamais exécuté : autorisé par la CSP. « < » échappé pour ne pas pouvoir fermer la balise.
    ...(page.donnees ? [`<script type="application/ld+json">${JSON.stringify(page.donnees).replaceAll('<', '\\u003c')}</script>`] : []),
  ].join('\n    ');
  const corps = page.ecran ? renderToString(<StaticRouter location={page.chemin}>{page.ecran}<PiedDePage /></StaticRouter>)
    .replace(/<!--\$!-->[\s\S]*?<!--\/\$-->/g, '') : ''; // la carte, chargée à la demande, n'a pas de version écrite
  return modele
    .replace(/<title>.*?<\/title>/, () => `<title>${titre}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${description}" />`)
    .replace(/<meta property="og:title"[^>]*>/, () => `<meta property="og:title" content="${titre}" />`)
    .replace('</head>', () => `  ${tetes}\n  </head>`)
    .replace('<div id="root"></div>', () => (corps ? `<div id="root" data-prerendu>${corps}</div>` : '<div id="root"></div>'));
}

export const planDuSite = () =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.filter((p) => p.planDuSite).map((p) => `  <url><loc>${SITE}${p.chemin}</loc></url>`).join('\n')}\n</urlset>\n`;
