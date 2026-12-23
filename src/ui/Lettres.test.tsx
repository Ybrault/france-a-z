import { render } from '@testing-library/react';
import { Lettres } from './Lettres';

const groupes = (texte: string) => [...render(<Lettres texte={texte} />).container.querySelectorAll('.lettres__mot')].map((g) => g.textContent);

it('un nom long peut passer à la ligne après un espace, un tiret ou une apostrophe, sans perdre de caractère', () => {
  expect(groupes('Ballancourt-sur-Essonne')).toEqual(['Ballancourt-', 'sur-', 'Essonne']);
  expect(groupes('Le Mesnil-l’Abbé')).toEqual(['Le', 'Mesnil-', 'l’', 'Abbé']);
});

it('transmet la longueur du plus grand morceau, pour réduire le texte s’il ne tient pas', () => {
  const { container } = render(<Lettres texte="Niederschaeffolsheim" />);
  expect(container.querySelector<HTMLElement>('.lettres')!.style.getPropertyValue('--n')).toBe('20');
});
