// Recettes liées dans l'astuce. Dans src/data.js, un lien s'écrit [[id|texte]] ; dans l'écran Modifier,
// Eric voit le texte simple et, dessous, la liste des recettes liées.
const LIEN = /\[\[([^\]|]+)\|([^\]]+)\]\]/g;
const PETITS = new Set(['a', 'au', 'aux', 'd', 'de', 'des', 'du', 'en', 'et', 'l', 'la', 'le', 'les']);
const LETTRE = /[\p{L}\p{N}]/u;

/** Sans accents ni majuscules, lettre par lettre : les positions restent celles du texte d'origine. */
const simple = s => Array.from({ length: s.length }, (_, i) => s[i].normalize('NFD')[0].toLowerCase()).join('');

/** « … des [[pois-angole|pois d'Angole]] » → { texte: « … des pois d'Angole », liens: [{ id, texte }] } */
export function lireAstuce(tip = '') {
  const liens = [];
  const texte = tip.replace(LIEN, (_, id, t) => { if (!liens.some(l => l.id === id)) liens.push({ id, texte: t }); return t; });
  return { texte, liens };
}

const entier = (s, de, a) => !(de > 0 && LETTRE.test(s[de - 1]) && LETTRE.test(s[de])) && !(a < s.length && LETTRE.test(s[a]) && LETTRE.test(s[a - 1]));

/** Position [début, fin] d'un texte exact, en mots entiers, hors des passages déjà pris. */
function position(texte, mot, pris = []) {
  if (!mot) return null;
  for (let i = texte.indexOf(mot); i >= 0; i = texte.indexOf(mot, i + 1)) {
    const f = i + mot.length;
    if (entier(texte, i, f) && !pris.some(([x, y]) => i < y && f > x)) return [i, f];
  }
  return null;
}

/** Retrouve le nom d'une recette dans l'astuce, même sans accents ou sans les petits mots
 *  (« riz pilaf piment végétarien » pour « Riz pilaf au piment végétarien »). Rend le texte trouvé, ou ''. */
export function nomDansTexte(texte, nom, pris = []) {
  const mots = m => [...m.matchAll(/[\p{L}\p{N}]+/gu)].map(x => ({ m: x[0], de: x.index, a: x.index + x[0].length })).filter(x => !PETITS.has(x.m));
  const cherche = mots(simple(nom)), dans = mots(simple(texte));
  const pareil = (a, b) => a === b || a === b + 's' || b === a + 's';
  if (!cherche.length) return '';
  for (let i = 0; i + cherche.length <= dans.length; i++) {
    if (!cherche.every((c, k) => pareil(c.m, dans[i + k].m))) continue;
    const de = dans[i].de, a = dans[i + cherche.length - 1].a, t = texte.slice(de, a);
    if (/[[\]|\n.!?;:]/.test(t) || pris.some(([x, y]) => de < y && a > x)) continue;
    return t;
  }
  return '';
}

/** Place chaque lien dans le texte : [{ lien, pos: [début, fin] | null }]. */
export function placer(texte, liens) {
  const pris = [];
  return liens.map(lien => {
    const pos = position(texte, lien.texte, pris);
    if (pos) pris.push(pos);
    return { lien, pos };
  });
}

const finir = t => { const s = t.trim(); return !s ? '' : /[.!?…]$/.test(s) ? s + ' ' : s + '. '; };

/** Ajoute une recette liée. Le lien se pose sur le texte sélectionné, sinon sur le nom de la recette
 *  s'il est déjà dans l'astuce ; sinon « Voir aussi : … » est ajouté à la fin. */
export function ajouterLien({ texte, liens }, recette, selection = '') {
  if (liens.some(l => l.id === recette.id)) return { texte, liens };
  const pris = placer(texte, liens).map(x => x.pos).filter(Boolean);
  const choisi = selection.trim();
  let mot = choisi && !/[[\]|\n]/.test(choisi) && position(texte, choisi, pris) ? choisi : nomDansTexte(texte, recette.name, pris);
  if (!mot) { mot = recette.name; texte = `${finir(texte)}Voir aussi : ${mot}.`; }
  return { texte, liens: [...liens, { id: recette.id, texte: mot }] };
}

/** Texte + liens → astuce à enregistrer. Un lien dont le texte a disparu est remis à la fin, jamais perdu. */
export function ecrireAstuce({ texte, liens }, nomDe = () => '') {
  let t = texte.trim();
  const poses = [];
  for (const { lien, pos } of placer(t, liens)) {
    if (pos) poses.push({ lien, pos });
    else {
      const debut = finir(t) + 'Voir aussi : ', mot = nomDe(lien.id) || lien.texte;
      poses.push({ lien: { ...lien, texte: mot }, pos: [debut.length, debut.length + mot.length] });
      t = `${debut}${mot}.`;
    }
  }
  for (const { lien, pos: [de, a] } of poses.sort((x, y) => y.pos[0] - x.pos[0])) t = `${t.slice(0, de)}[[${lien.id}|${lien.texte}]]${t.slice(a)}`;
  return t;
}
