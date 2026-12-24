import { changerTransports, minPropose, REGLAGES_DEFAUT, CLE_STOCKAGE, creerDefi } from './defi';
import type { Commune, Reglages } from './types';

const c = (code: string): Commune => ({ code, nom: code, lat: 47, lon: 2, pop: 1, dep: '01' });
const reglages: Reglages = { rayonKm: 80, duree: 'semaine', transports: ['train'] };

it('défi vierge : lettre courante A, réglages par défaut', () => {
  const d = creerDefi().getState();
  expect(d.lettreCourante()).toBe('A');
  expect(d.reglagesProposes()).toEqual({ rayonKm: 150, duree: 'weekend', transports: ['voiture'], popMin: 1000, popMax: null, minKm: 50 });
  expect(d.depart).toBeNull();
});

it('avance lettre par lettre, dans l’ordre seulement', () => {
  const s = creerDefi();
  s.getState().marquerFaite('B');
  expect(s.getState().lettreCourante()).toBe('A');
  s.getState().marquerFaite('A'); // pas de commune tirée : ignoré
  expect(s.getState().lettreCourante()).toBe('A');
  s.getState().enregistrerTirage('A', c('a1'), reglages, 80);
  s.getState().marquerFaite('A');
  expect(s.getState().lettreCourante()).toBe('B');
  expect(s.getState().lettres.A?.faite).toBe(true);
  expect(s.getState().lettres.A?.faiteLe).toMatch(/^\d{4}-\d{2}-\d{2}/);
});

it('relancer écarte l’ancienne commune et refuse une 3e relance', () => {
  const s = creerDefi();
  s.getState().enregistrerTirage('A', c('a1'), reglages, 80);
  s.getState().relancer('A', c('a2'), 80);
  s.getState().relancer('A', c('a3'), 120);
  s.getState().relancer('A', c('a4'), 120);
  const a = s.getState().lettres.A!;
  expect(a.commune?.code).toBe('a3');
  expect(a.ecartees).toEqual(['a1', 'a2']);
  expect(a.relances).toBe(2);
  expect(a.rayonEffectifKm).toBe(120);
});

it('un nouveau tirage sur une lettre déjà tirée ne remet pas les relances à zéro', () => {
  const s = creerDefi();
  s.getState().enregistrerTirage('A', c('a1'), reglages, 80);
  s.getState().relancer('A', c('a2'), 80);
  s.getState().enregistrerTirage('A', c('a9'), reglages, 80);
  expect(s.getState().lettres.A?.commune?.code).toBe('a2');
});

it('propose les réglages de la dernière lettre tirée', () => {
  const s = creerDefi();
  s.getState().enregistrerTirage('A', c('a1'), reglages, 80);
  s.getState().marquerFaite('A');
  expect(s.getState().reglagesProposes()).toEqual({ ...reglages, minKm: 100 });
});

it('persiste et relit l’état', () => {
  const s = creerDefi();
  s.getState().definirDepart({ lat: 47.2, lon: -1.5, libelle: 'Nantes' });
  s.getState().enregistrerTirage('A', c('a1'), reglages, 80);
  const relu = creerDefi().getState();
  expect(relu.depart?.libelle).toBe('Nantes');
  expect(relu.lettres.A?.commune?.code).toBe('a1');
});

it.each([['{'], ['{"state":{"version":0,"lettres":{}},"version":0}'], ['{"state":{"lettres":"oups","depart":42},"version":1}'], ['null']])(
  'stockage abîmé %s → défi vierge, sans exception',
  (contenu) => {
    localStorage.setItem(CLE_STOCKAGE, contenu);
    const d = creerDefi().getState();
    expect(d.depart).toBeNull();
    expect(d.lettres).toEqual({});
    expect(d.lettreCourante()).toBe('A');
  },
);

it('Z faite : plus de lettre courante ; réinitialiser repart de A', () => {
  const s = creerDefi();
  for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    s.getState().enregistrerTirage(l as 'A', c(l), reglages, 80);
    s.getState().marquerFaite(l as 'A');
  }
  expect(s.getState().lettreCourante()).toBeNull();
  s.getState().reinitialiser();
  expect(s.getState().lettreCourante()).toBe('A');
});

it.each([
  ['réglages vides', { reglages: {} }],
  ['rayon nul', { reglages: { rayonKm: 0, duree: 'weekend', transports: ['voiture'] } }],
  ['transport inconnu', { reglages: { rayonKm: 150, duree: 'weekend', transports: ['fusée'] } }],
  ['commune sans population', { commune: { code: '1', nom: 'A', lat: 47, lon: 1, dep: '44' } }],
  ['relances négatives', { relances: -1 }],
])('lettre à moitié valide (%s) : ignorée', (_, defaut) => {
  const saine = { commune: { code: '44001', nom: 'Abbaretz', lat: 47.5, lon: -1.5, pop: 2000, dep: '44' }, ecartees: [], relances: 0, reglages: { rayonKm: 150, duree: 'weekend', transports: ['voiture'] }, rayonEffectifKm: 150, faite: false };
  localStorage.setItem(CLE_STOCKAGE, JSON.stringify({ state: { depart: null, lettres: { A: { ...saine, ...defaut } } }, version: 1 }));
  expect(creerDefi().getState().lettres.A).toBeUndefined();
  localStorage.setItem(CLE_STOCKAGE, JSON.stringify({ state: { depart: null, lettres: { A: saine } }, version: 1 }));
  expect(creerDefi().getState().lettres.A?.commune?.nom).toBe('Abbaretz');
});

it('un défi commencé avant la distance minimale la reçoit pour les lettres suivantes', () => {
  const d = creerDefi();
  d.getState().reinitialiser();
  const commune = { code: '44001', nom: 'Abbaretz', lat: 47.5, lon: -1.5, pop: 2000, dep: '44' };
  d.getState().enregistrerTirage('A', commune, reglages, 80);
  expect(d.getState().reglagesProposes()).toEqual({ ...reglages, minKm: 100 });
  d.getState().reinitialiser();
  d.getState().enregistrerTirage('A', commune, { ...reglages, minKm: 0 }, 80);
  expect(d.getState().reglagesProposes().minKm, 'distance choisie à la main : gardée, même sans vélo').toBe(0);
  d.getState().reinitialiser();
  d.getState().enregistrerTirage('A', commune, { ...reglages, transports: ['train', 'velo'], minKm: 0 }, 80);
  expect(d.getState().reglagesProposes().minKm).toBe(0);
});

it('un défi à vélo survit au rechargement', () => {
  const d = creerDefi();
  d.getState().reinitialiser();
  d.getState().enregistrerTirage('A', { code: '44001', nom: 'Abbaretz', lat: 47.5, lon: -1.5, pop: 2000, dep: '44' }, { ...reglages, transports: ['velo'] }, 80);
  expect(creerDefi().getState().lettres.A?.reglages.transports).toEqual(['velo']);
});

it('l’avion a été retiré : les lettres tirées avec lui sont gardées', () => {
  const commune = { code: '44001', nom: 'Abbaretz', lat: 47.5, lon: -1.5, pop: 2000, dep: '44' };
  const lettre = (...transports: string[]) => ({ commune, ecartees: [], relances: 0, reglages: { ...reglages, transports }, rayonEffectifKm: 150, faite: true });
  localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: null, lettres: { A: lettre('avion'), B: lettre('voiture', 'avion') } } }));
  const { lettres } = creerDefi().getState();
  expect(lettres.A).toMatchObject({ faite: true, reglages: { transports: ['train'] } });
  expect(lettres.B?.reglages.transports).toEqual(['voiture']);
});

it('une distance choisie sous 50 km en voiture est gardée pour la lettre suivante', () => {
  const d = creerDefi();
  d.getState().reinitialiser();
  d.getState().enregistrerTirage('A', { code: '44001', nom: 'Abbaretz', lat: 47.5, lon: -1.5, pop: 2000, dep: '44' }, { rayonKm: 30, duree: 'weekend', transports: ['voiture'], minKm: 10 }, 30);
  expect(d.getState().reglagesProposes()).toMatchObject({ rayonKm: 30, minKm: 10 });
});

it.each([
  [['voiture'], 50], [['moto'], 25], [['train'], 100], [['velo'], 0],
  [['voiture', 'moto'], 25], [['voiture', 'train'], 50], [['train', 'velo'], 0], [[], 50],
] as [Reglages['transports'], number][])('distance minimale proposée en %j : %i km', (transports, km) => {
  expect(minPropose(transports)).toBe(km);
  expect(changerTransports(REGLAGES_DEFAUT, transports).minKm).toBe(km);
  expect(changerTransports({ ...REGLAGES_DEFAUT, minKm: 75 }, transports).minKm, 'choisie à la main').toBe(75);
});

it.each([
  [['train'], 300], [['train', 'velo'], 300], [['voiture', 'train'], 150], [['voiture'], 150], [['moto'], 150], [['velo'], 75],
] as [Reglages['transports'], number][])('rayon proposé le weekend en %j : %i km', (transports, km) => {
  expect(changerTransports(REGLAGES_DEFAUT, transports).rayonKm).toBe(km);
  expect(changerTransports({ ...REGLAGES_DEFAUT, rayonKm: 200 }, transports).rayonKm, 'choisi à la main').toBe(200);
});
