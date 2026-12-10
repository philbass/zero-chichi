// Lecture et écriture du fichier src/repliques.js (La réponse du cuisinier).
// Servent au relais de l'admin (worker-admin/) pour ajouter une réplique sans exécuter le fichier.

export const ENTETE = `// La réponse du cuisinier : une question sérieuse, une réponse en cuisine.
// Une réplique par date (mois-jour), rangées selon les saisons et les fêtes (Noël, Chandeleur, 14 juillet, Halloween…).
// Le 29 février reprend la réplique du 28. La rubrique a démarré le 10 décembre 2026 avec la réplique fétiche.
// Ce fichier est aussi modifié par Zéro Chichi Admin (onglet Répliques) : garder une réplique par ligne.
`;

const LIGNE_DATE = /^\s*'(\d{2}-\d{2})':\s*(\[.*\]),?\s*$/;
const LIGNE_RESERVE = /^\s*(\[.*\]),?\s*$/;

/** { calendrier: { 'MM-JJ': [question, réponse] }, reserve: [[question, réponse], …] } */
export function lireRepliques(texte) {
  const calendrier = {}, reserve = [];
  let zone = '';
  for (const l of texte.split('\n')) {
    if (/export const CALENDRIER\b/.test(l)) { zone = 'cal'; continue; }
    if (/export const RESERVE\b/.test(l)) { zone = 'res'; continue; }
    if (/^\s*[}\]];?\s*$/.test(l)) { zone = ''; continue; }
    let m;
    if (zone === 'cal' && (m = l.match(LIGNE_DATE))) calendrier[m[1]] = JSON.parse(m[2]);
    else if (zone === 'res' && (m = l.match(LIGNE_RESERVE))) reserve.push(JSON.parse(m[1]));
  }
  return { calendrier, reserve };
}

const paire = ([q, r]) => `[${JSON.stringify(q)}, ${JSON.stringify(r)}]`;

export function ecrireRepliques({ calendrier, reserve }) {
  const dates = Object.keys(calendrier).sort();
  return ENTETE + 'export const CALENDRIER = {\n'
    + dates.map(k => `  '${k}': ${paire(calendrier[k])},`).join('\n')
    + '\n};\n\n// Répliques mises de côté (remplacées ou ajoutées sans date), pour plus tard.\nexport const RESERVE = [\n'
    + reserve.map(p => `  ${paire(p)},`).join('\n') + (reserve.length ? '\n' : '')
    + '];\n';
}

/**
 * Ajoute une réplique. `date` 'MM-JJ' : elle prend la place de celle du jour, qui part dans la réserve.
 * Sans date : elle va dans la réserve. `depuisReserve` : position dans la réserve d'une réplique qu'on programme.
 */
export function ajouterReplique(donnees, { q, r, date = null, depuisReserve = null }) {
  const calendrier = { ...donnees.calendrier };
  const reserve = [...donnees.reserve];
  const nouvelle = [q, r];
  if (depuisReserve !== null && depuisReserve !== undefined) reserve.splice(depuisReserve, 1);
  let remplacee = null;
  if (date) {
    remplacee = calendrier[date] || null;
    calendrier[date] = nouvelle;
    if (remplacee) reserve.push(remplacee);
  } else {
    reserve.push(nouvelle);
  }
  return { calendrier, reserve, remplacee };
}
