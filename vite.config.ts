/// <reference types="vitest/config" />
import { existsSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Règles de sécurité du navigateur (CSP). GitHub Pages ne permet pas d'en-têtes : elles sont posées dans la page, au build seulement
 * (le serveur de développement a besoin de scripts en ligne). Aucun script en ligne ni `eval` autorisé.
 * Toute nouvelle source de données doit être ajoutée à `connect-src`.
 */
const STATS = /^[a-z0-9-]+$/.test(process.env.VITE_GOATCOUNTER ?? '') ? ` https://${process.env.VITE_GOATCOUNTER}.goatcounter.com` : '';
// Dans l'appli, les fiches viennent du site (voir src/appli/natif.ts).
const APPLI = process.env.VITE_APPLI === 'oui';
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  `img-src 'self' data: blob: https://*.wikimedia.org${STATS}`,
  `connect-src 'self'${APPLI ? ' https://abecedetour.fr' : ''} https://api-adresse.data.gouv.fr https://query.wikidata.org https://fr.wikipedia.org https://overpass-api.de https://tiles.openfreemap.org`,
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const csp = (): Plugin => ({
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
    { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head-prepend' },
  ],
});

// Les pages publiques des communes ne sont écrites que si des fiches ont été préparées : sans elles, aucun lien n'y mène.
const FICHES = 'public/donnees/fiches';
const PAGES_COMMUNES = !APPLI && existsSync(FICHES) && readdirSync(FICHES).some((f) => f.endsWith('.json'));

// Sur GitHub Pages le site vit sous /france-a-z/ : le chemin de base vient de la variable VITE_BASE.
export default defineConfig(({ isSsrBuild: isSsr }) => ({
  base: process.env.VITE_BASE ?? '/',
  define: { 'import.meta.env.VITE_PAGES_COMMUNES': JSON.stringify(PAGES_COMMUNES ? 'oui' : '') },
  plugins: [react({ jsxImportSource: '#typo' }), csp()],
  build: { rolldownOptions: { input: isSsr ? undefined : APPLI ? ['index.html'] : ['index.html', 'commune.html'] } },
  optimizeDeps: { exclude: ['maplibre-gl'] },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    css: false,
  },
}));
