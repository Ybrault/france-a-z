import { distanceKm } from './geo';

it('Paris – Marseille ≈ 661 km', () => {
  const d = distanceKm({ lat: 48.8566, lon: 2.3522 }, { lat: 43.2965, lon: 5.3698 });
  expect(Math.abs(d - 661)).toBeLessThan(2);
});
it('même point = 0', () => expect(distanceKm({ lat: 47, lon: 2 }, { lat: 47, lon: 2 })).toBe(0));
