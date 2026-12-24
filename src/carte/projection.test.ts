import departements from './departements.json';
import { HAUTEUR, LARGEUR, projeter, rayonEnPixels } from './projection';

const villes = {
  paris: { lat: 48.8566, lon: 2.3522 }, brest: { lat: 48.3904, lon: -4.4861 }, strasbourg: { lat: 48.5734, lon: 7.7521 },
  nice: { lat: 43.7102, lon: 7.262 }, ajaccio: { lat: 41.9192, lon: 8.7386 }, lille: { lat: 50.6292, lon: 3.0573 },
  perpignan: { lat: 42.6887, lon: 2.8948 },
};

it('les grandes villes tombent dans le cadre', () => {
  for (const v of Object.values(villes)) {
    const [x, y] = projeter(v);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(LARGEUR);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(HAUTEUR);
  }
});

it('ouest à gauche, nord en haut', () => {
  expect(projeter(villes.brest)[0]).toBeLessThan(projeter(villes.strasbourg)[0]);
  expect(projeter(villes.lille)[1]).toBeLessThan(projeter(villes.perpignan)[1]);
});

it('rayonEnPixels correspond à la distance projetée, à 2 % près', () => {
  const [x0, y0] = projeter(villes.paris);
  const [x1, y1] = projeter({ lat: villes.paris.lat + 100 / 111.195, lon: villes.paris.lon });
  const attendu = Math.hypot(x1 - x0, y1 - y0);
  expect(Math.abs(rayonEnPixels(villes.paris, 100) - attendu) / attendu).toBeLessThan(0.02);
});

describe('la Corse', () => {
  const cadre = (codes: (c: string) => boolean) => {
    const xy = departements.filter((d) => codes(d.code)).flatMap((d) => [...d.d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]));
    const [xs, ys] = [xy.map((p) => p[0]!), xy.map((p) => p[1]!)];
    return { gauche: Math.min(...xs), droite: Math.max(...xs), haut: Math.min(...ys), bas: Math.max(...ys) };
  };
  const corse = cadre((c) => /^2[AB]$/.test(c));
  const continent = cadre((c) => !/^2[AB]$/.test(c));

  it('reste près du continent, sans déséquilibrer la carte à droite', () => {
    expect(corse.droite - continent.droite).toBeLessThan(35);
    expect(corse.gauche).toBeGreaterThan(projeter(villes.nice)[0] - 60);
  });

  it('la carte est centrée dans son cadre', () => {
    const [gauche, droite] = [Math.min(corse.gauche, continent.gauche), LARGEUR - Math.max(corse.droite, continent.droite)];
    expect(Math.abs(gauche - droite)).toBeLessThan(2);
  });

  it.each([['Ajaccio', villes.ajaccio], ['Bastia', { lat: 42.6977, lon: 9.4508 }], ['Bonifacio', { lat: 41.3874, lon: 9.1592 }]])('%s tombe sur le dessin de l’île', (_, ville) => {
    const [x, y] = projeter(ville);
    expect(x).toBeGreaterThan(corse.gauche);
    expect(x).toBeLessThan(corse.droite + 1);
    expect(y).toBeGreaterThan(corse.haut);
    expect(y).toBeLessThan(corse.bas);
  });
});
