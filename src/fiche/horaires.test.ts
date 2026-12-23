import { horairesEnFrancais } from './horaires';

it.each([
  ['Th-Mo 12:00-13:30,19:00-21:00', 'jeu.-lun. 12:00-13:30, 19:00-21:00'],
  ['Tu-Fr 10:00-18:00; Sa,Su 14:00-18:00; Mo off', 'mar.-ven. 10:00-18:00 ; sam., dim. 14:00-18:00 ; lun. fermé'],
  ['24/7', '24 h/24, 7 j/7'],
  ['May-Oct 09:15-18:00; PH closed', 'mai-oct. 09:15-18:00 ; jours fériés fermé'],
  ['Mo-Su,PH 08:00-20:00', 'lun.-dim., jours fériés 08:00-20:00'],
  ['"sur rendez-vous"', 'sur rendez-vous'],
  ['Mo-Fr by appointment', 'lun.-ven. sur rendez-vous'],
  ['Sur place, tous les jours', 'Sur place, tous les jours'],
])('%s', (brut, lisible) => {
  expect(horairesEnFrancais(brut)).toBe(lisible);
});
