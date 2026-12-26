import { render } from '@testing-library/react';
import { typographie } from './typographie';

const visible = (t: string) => typographie(t).replaceAll('\u00a0', '~');

it.each([
  ['Et si tu découvrais la France autrement ? Une lettre', 'Et si tu découvrais la France autrement~? Une lettre'],
  ['Tout effacer ?', 'Tout effacer~?'],
  ['Alphabet terminé : 26 lettres', 'Alphabet terminé~: 26 lettres'],
  ['Appuie sur « Utiliser ma position ».', 'Appuie sur «~Utiliser ma position~».'],
  ['à moins de 50 km, en 2 h', 'à moins de 50~km, en 2~h'],
  ['Morbihan (56) · 300 habitants', 'Morbihan (56)~· 300 habitants'],
  ['Du A au Z, la France de A à Z.', 'Du A~au~Z, la France de A~à~Z.'],
  ['26 lettres, 3 minutes et 12 maisons', '26 lettres, 3 minutes et 12 maisons'],
])('%s', (texte, attendu) => {
  expect(visible(texte)).toBe(attendu);
  expect(typographie(typographie(texte))).toBe(typographie(texte));
});

it('s’applique à tout texte affiché, même coupé par une variable, sans changer les attributs', () => {
  const nom = 'Angles';
  const { container } = render(<p title="Où ?">Que faire à {nom} ? <b>« {nom} »</b></p>);
  expect(container.innerHTML.replaceAll('&nbsp;', '~')).toBe('<p title="Où ?">Que faire à Angles~? <b>«~Angles~»</b></p>');
});

it('un nombre calculé reste sur la même ligne que son unité', () => {
  const { container } = render(<p>240 habitants · {666} km de Paris, <b>{12}</b> min</p>);
  expect(container.textContent!.replaceAll('\u00a0', '~')).toBe('240 habitants~· 666~km de Paris, 12~min');
});
