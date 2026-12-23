const MOTS: Record<string, string> = {
  Mo: 'lun.', Tu: 'mar.', We: 'mer.', Th: 'jeu.', Fr: 'ven.', Sa: 'sam.', Su: 'dim.', PH: 'jours fériés', SH: 'vacances scolaires',
  Jan: 'janv.', Feb: 'févr.', Mar: 'mars', Apr: 'avr.', May: 'mai', Jun: 'juin', Jul: 'juil.', Aug: 'août', Sep: 'sept.', Oct: 'oct.', Nov: 'nov.', Dec: 'déc.',
  off: 'fermé', Off: 'fermé', closed: 'fermé', Closed: 'fermé', open: 'ouvert', easter: 'Pâques', week: 'semaine', sunrise: 'lever du soleil', sunset: 'coucher du soleil',
};
const MOT = new RegExp(`(?<![\\p{L}])(${Object.keys(MOTS).join('|')})(?![\\p{L}])`, 'gu');

/** Les horaires d'OpenStreetMap sont écrits en abrégé anglais (« Th-Mo 12:00-13:30 ») : seuls les mots changent, jamais les heures. */
export function horairesEnFrancais(brut: string): string {
  return brut
    .replaceAll('"', '')
    .replace(/24\/7/g, '24 h/24, 7 j/7')
    .replace(/(by|on) (appointment|reservation)/gi, 'sur rendez-vous')
    .replace(MOT, (m) => MOTS[m])
    .replace(/\s*;\s*/g, ' ; ')
    .replace(/,(?=\S)/g, ', ')
    .trim();
}
