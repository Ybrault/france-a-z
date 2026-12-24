import { communesAdmissibles, estChezToi } from './admissibles';
import type { Commune, Point, Reglages } from './types';

const depart: Point = { lat: 47, lon: 2 };
/** Commune à `km` au nord du départ (1° de latitude ≈ 111,2 km). */
const aKm = (code: string, km: number): Commune => ({ code, nom: code, lat: 47 + km / 111.195, lon: 2, pop: 1, dep: '01' });
const pres = (c: Commune, km = 1): Point => ({ lat: c.lat + km / 111.195, lon: c.lon });
const r = (rayonKm: number | null, ...transports: Reglages['transports']): Reglages => ({ rayonKm, duree: 'weekend', transports });

const jeu = [aKm('c10', 10), aKm('c40', 40), aKm('c49', 49), aKm('c60', 60), aKm('c200', 200), aKm('c350', 350), aKm('c400', 400)];
const base = { communes: jeu, depart, gares: [] as Point[], exclues: [] as string[] };
const codes = (cs: Commune[]) => cs.map((c) => c.code);

it('voiture : seules les communes dans le rayon', () => {
  const a = communesAdmissibles({ ...base, reglages: r(50, 'voiture') });
  expect(codes(a.communes)).toEqual(['c10', 'c40', 'c49']);
  expect(a).toMatchObject({ elargi: false, rayonEffectifKm: 50 });
});

it('toute la France : toutes', () => {
  const a = communesAdmissibles({ ...base, reglages: r(null, 'voiture') });
  expect(a.communes).toHaveLength(7);
  expect(a).toMatchObject({ elargi: false, rayonEffectifKm: null });
});

it('train : à 10 km au plus d’une gare', () => {
  const gares = [pres(jeu[0], 9), pres(jeu[1], 11), pres(jeu[2], 2), pres(jeu[3], 3)];
  const a = communesAdmissibles({ ...base, gares, reglages: r(100, 'train') });
  expect(codes(a.communes)).toEqual(['c10', 'c49', 'c60']);
});

it('voiture cochée avec d’autres : aucun filtre', () => {
  const a = communesAdmissibles({ ...base, reglages: r(null, 'voiture', 'train') });
  expect(a.communes).toHaveLength(7);
});

it('aucun transport coché : traité comme voiture', () => {
  expect(communesAdmissibles({ ...base, reglages: r(50) }).communes).toHaveLength(3);
});

it('retire les communes écartées', () => {
  const a = communesAdmissibles({ ...base, exclues: ['c40'], reglages: r(70, 'voiture') });
  expect(codes(a.communes)).toEqual(['c10', 'c49', 'c60']);
});

it('élargit le rayon jusqu’à 3 communes', () => {
  const a = communesAdmissibles({ ...base, reglages: r(15, 'voiture') });
  expect(a.elargi).toBe(true);
  expect(a.rayonEffectifKm).toBeGreaterThan(15);
  expect(a.communes.length).toBeGreaterThanOrEqual(3);
  expect(codes(a.communes)).not.toContain('c200');
});

it('moins de 3 communes en tout : renvoie ce qui existe, toute la France', () => {
  const a = communesAdmissibles({ ...base, communes: [aKm('seule', 900)], reglages: r(10, 'voiture') });
  expect(codes(a.communes)).toEqual(['seule']);
  expect(a).toMatchObject({ elargi: true, rayonEffectifKm: null });
});

it('jeu vide : liste vide sans exception', () => {
  const a = communesAdmissibles({ ...base, communes: [], reglages: r(10, 'voiture') });
  expect(a.communes).toEqual([]);
});

it('ne signale pas d’élargissement si le rayon demandé suffit déjà sans les écartées', () => {
  const a = communesAdmissibles({ ...base, exclues: ['c10'], reglages: r(50, 'voiture') });
  expect(a.elargi).toBe(false);
  expect(codes(a.communes)).toEqual(['c40', 'c49']);
});

describe('taille de la commune', () => {
  const pop = (code: string, km: number, habitants: number): Commune => ({ ...aKm(code, km), pop: habitants });
  const tailles = [pop('hameau', 10, 96), pop('village', 20, 800), pop('bourg', 30, 3000), pop('ville', 40, 25000), pop('metropole', 45, 300000)];

  it('popMin écarte les communes trop petites', () => {
    const a = communesAdmissibles({ ...base, communes: tailles, reglages: { ...r(50, 'voiture'), popMin: 1000 } });
    expect(codes(a.communes)).toEqual(['bourg', 'ville', 'metropole']);
  });

  it('popMax écarte les grandes villes', () => {
    const a = communesAdmissibles({ ...base, communes: tailles, reglages: { ...r(50, 'voiture'), popMin: 500, popMax: 100000 } });
    expect(codes(a.communes)).toEqual(['village', 'bourg', 'ville']);
  });

  it('sans réglage de taille : toutes les communes', () => {
    expect(communesAdmissibles({ ...base, communes: tailles, reglages: r(50, 'voiture') }).communes).toHaveLength(5);
  });

  it('trop peu de communes assez grandes dans le rayon : le rayon s’élargit', () => {
    const jeuLarge = [...tailles, pop('loin1', 200, 40000), pop('loin2', 210, 60000)];
    const a = communesAdmissibles({ ...base, communes: jeuLarge, reglages: { ...r(50, 'voiture'), popMin: 20000 } });
    expect(a.elargi).toBe(true);
    expect(codes(a.communes)).toEqual(['ville', 'metropole', 'loin1', 'loin2']);
  });
});

it('rayon nul ou invalide : se termine quand même', () => {
  const r = communesAdmissibles({ communes: [], gares: [], depart: { lat: 47, lon: -1.5 }, reglages: { rayonKm: 0, duree: 'weekend', transports: ['voiture'] }, exclues: [] });
  expect(r.communes).toEqual([]);
});

describe('distance minimale', () => {
  const jeu = [10, 30, 60, 80, 120, 140].map((km) => aKm(`k${km}`, km));
  const tire = (communes: Commune[], rayonKm: number | null, minKm?: number, exclues: string[] = []) =>
    communesAdmissibles({ ...base, communes, exclues, reglages: { ...r(rayonKm, 'voiture'), minKm } });

  it('écarte les communes trop proches du départ', () => {
    const a = tire(jeu, 150, 50);
    expect(codes(a.communes)).toEqual(['k60', 'k80', 'k120', 'k140']);
    expect(a).toMatchObject({ minEffectifKm: 50, elargi: false });
  });

  it('absente ou nulle : rien n’est écarté', () => {
    expect(tire(jeu, 150).communes).toHaveLength(6);
    expect(tire(jeu, 150, 0).communes).toHaveLength(6);
  });

  it('rayon plus petit que le minimum : le minimum descend à la moitié du rayon', () => {
    const a = tire([aKm('p5', 5), aKm('p20', 20), aKm('p25', 25), aKm('p28', 28)], 30, 50);
    expect(a.minEffectifKm).toBe(15);
    expect(codes(a.communes)).toEqual(['p20', 'p25', 'p28']);
  });

  it('pas assez de communes : le rayon s’élargit avant de toucher au minimum', () => {
    const a = tire([aKm('pres', 10), aKm('l1', 140), aKm('l2', 200), aKm('l3', 210)], 150, 50);
    expect(codes(a.communes)).toEqual(['l1', 'l2', 'l3']);
    expect(a).toMatchObject({ minEffectifKm: 50, elargi: true });
  });

  it('lettre rare : plutôt une seule commune assez loin qu’une commune trop proche', () => {
    const a = tire([aKm('pres', 10), aKm('loin', 200)], 150, 50);
    expect(codes(a.communes)).toEqual(['loin']);
    expect(a).toMatchObject({ minEffectifKm: 50, rayonEffectifKm: null });
  });

  it('le minimum ne saute que s’il n’y a rien d’autre en France', () => {
    const a = tire([aKm('pres', 10)], 150, 50);
    expect(codes(a.communes)).toEqual(['pres']);
    expect(a.minEffectifKm).toBe(0);
  });

  it('une relance ne ramène pas les communes proches', () => {
    expect(codes(tire(jeu, 150, 50, ['k60', 'k80']).communes)).toEqual(['k120', 'k140']);
  });
});

describe('vélo', () => {
  const gareA = (c: Commune, km: number) => ({ lat: c.lat + km / 111.195, lon: c.lon });
  const loin = aKm('loin', 200);

  it('seul : tout le rayon choisi, sans filtre', () => {
    const a = communesAdmissibles({ ...base, communes: [10, 40, 70].map((k) => aKm(`v${k}`, k)), reglages: r(75, 'velo') });
    expect(codes(a.communes)).toEqual(['v10', 'v40', 'v70']);
  });

  it('avec le train : jusqu’à 30 km de la gare d’arrivée, au lieu de 10', () => {
    const p = { ...base, communes: [loin], gares: [gareA(loin, 20)] };
    expect(communesAdmissibles({ ...p, reglages: r(null, 'train') }).communes).toEqual([]);
    expect(codes(communesAdmissibles({ ...p, reglages: r(null, 'train', 'velo') }).communes)).toEqual(['loin']);
  });

  it('avec le train : les communes à portée de vélo du départ restent possibles sans gare', () => {
    const a = communesAdmissibles({ ...base, communes: [aKm('v60', 60), loin], gares: [], reglages: r(null, 'train', 'velo') });
    expect(codes(a.communes)).toEqual(['v60']);
  });
});

it('moto : comme la voiture, aucun filtre, même avec le train', () => {
  expect(communesAdmissibles({ ...base, reglages: r(50, 'moto') }).communes).toHaveLength(3);
  expect(communesAdmissibles({ ...base, reglages: r(null, 'train', 'moto') }).communes).toHaveLength(7);
});

it('commune de départ : reconnue par son nom ou parce qu’on y est', () => {
  const nantes: Commune = { code: '44109', nom: 'Nantes', lat: 47.2316, lon: -1.5483, pop: 320000, dep: '44' };
  const a = (libelle: string, km: number) => ({ lat: nantes.lat + km / 111.195, lon: nantes.lon, libelle });
  expect(estChezToi(nantes, a('Nantes', 5))).toBe(true);
  expect(estChezToi(nantes, a('Nantes (44)', 5))).toBe(true);
  expect(estChezToi(nantes, a('12 Rue de la Paix 44000 Nantes', 5))).toBe(true);
  expect(estChezToi(nantes, a('ma position', 1))).toBe(true);
  expect(estChezToi(nantes, a('Rezé', 5))).toBe(false);
  expect(estChezToi(nantes, a('Nantes', 80)), 'homonyme éloigné').toBe(false);
});
