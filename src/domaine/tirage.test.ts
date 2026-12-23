import { hasardCrypto, peutRelancer, tirer } from './tirage';
import type { Commune } from './types';

const c = (code: string): Commune => ({ code, nom: code, lat: 0, lon: 0, pop: 1, dep: '01' });
const trois = [c('a'), c('b'), c('c')];

it('suit le hasard fourni', () => {
  expect(tirer(trois, () => 0).code).toBe('a');
  expect(tirer(trois, () => 0.5).code).toBe('b');
  expect(tirer(trois, () => 0.999).code).toBe('c');
});

it('est équiprobable avec le hasard cryptographique', () => {
  const n: Record<string, number> = { a: 0, b: 0, c: 0 };
  for (let i = 0; i < 30000; i++) n[tirer(trois, hasardCrypto).code]++;
  for (const k of Object.keys(n)) {
    expect(n[k] / 30000).toBeGreaterThan(0.31);
    expect(n[k] / 30000).toBeLessThan(0.36);
  }
});

it('hasardCrypto reste dans [0, 1)', () => {
  for (let i = 0; i < 1000; i++) {
    const h = hasardCrypto();
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(1);
  }
});

it('refuse une liste vide', () => expect(() => tirer([])).toThrow());

it('peutRelancer', () => {
  expect(peutRelancer(2, 10)).toBe(false);
  expect(peutRelancer(1, 0)).toBe(false);
  expect(peutRelancer(0, 1)).toBe(true);
});
