import { render, screen } from '@testing-library/react';
import { useEcran } from './ecran';

function Ecran({ titre }: { titre: string }) {
  useEcran(titre);
  return <main><h1>{titre}</h1></main>;
}

it('chaque écran nomme l’onglet et, après le premier affichage, donne le focus à son titre', () => {
  const { unmount } = render(<Ecran titre="Premier" />);
  expect(document.title).toBe('Premier · Abécédétour');
  expect(screen.getByRole('heading')).not.toHaveFocus();
  unmount();
  render(<Ecran titre="Second" />);
  expect(document.title).toBe('Second · Abécédétour');
  expect(screen.getByRole('heading', { name: 'Second' })).toHaveFocus();
});
