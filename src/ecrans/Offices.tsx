import type { Office } from '../donnees/offices';

const pourAppel = (tel: string) => tel.replace(/[^+\d]/g, '');

/** Offices de la commune, ou le plus proche quand elle n'en a pas. */
export function Offices({ offices }: { offices: Office[] }) {
  return (
    <ul className="adresses">
      {offices.map((o) => (
        <li key={`${o.nom}-${o.lat}-${o.lon}`}>
          <strong className="adresses__nom">{o.nom}</strong>
          <span className="adresses__infos">{[o.adresse, [o.cp, o.ville].filter(Boolean).join(' '), o.km ? `à ${o.km} km` : null].filter(Boolean).join(' · ')}</span>
          <span className="offices__contacts">
            {o.tel && <a href={`tel:${pourAppel(o.tel)}`}>{o.tel}</a>}
            {o.mail && <a href={`mailto:${o.mail}`}>{o.mail}</a>}
            {o.site && <a href={o.site} target="_blank" rel="noreferrer noopener">Site internet</a>}
          </span>
        </li>
      ))}
    </ul>
  );
}
