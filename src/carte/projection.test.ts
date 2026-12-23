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
