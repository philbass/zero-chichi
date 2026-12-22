// node admin/test/liens.test.mjs
import assert from 'node:assert/strict';
import { lireAstuce, ecrireAstuce, ajouterLien, nomDansTexte } from '../liens.js';
import * as data from '../../src/data.js';

const riz = { id: 'riz', name: 'Riz pilaf au piment végétarien' };
// Sans « au », comme Eric l'avait écrit
let a = ajouterLien(lireAstuce("Sers avec des [[pois-angole|pois d'Angole]] ou un riz pilaf piment végétarien"), riz);
assert.equal(ecrireAstuce(a), "Sers avec des [[pois-angole|pois d'Angole]] ou un [[riz|riz pilaf piment végétarien]]");
assert.equal(ajouterLien(a, riz).liens.length, 2);                         // pas de doublon
// Absent de l'astuce, ou astuce vide
assert.equal(ecrireAstuce(ajouterLien(lireAstuce('Sers chaud'), riz)), 'Sers chaud. Voir aussi : [[riz|Riz pilaf au piment végétarien]].');
assert.equal(ecrireAstuce(ajouterLien(lireAstuce(''), riz)), 'Voir aussi : [[riz|Riz pilaf au piment végétarien]].');
// Texte sélectionné
assert.equal(ecrireAstuce(ajouterLien(lireAstuce('Sers avec du riz blanc.'), riz, 'riz blanc')), 'Sers avec du [[riz|riz blanc]].');
// Lien dont le texte a été effacé : remis à la fin ; lien retiré : texte simple
assert.equal(ecrireAstuce({ texte: 'Autre chose.', liens: [{ id: 'riz', texte: 'riz pilaf' }] }, () => riz.name), 'Autre chose. Voir aussi : [[riz|Riz pilaf au piment végétarien]].');
assert.equal(ecrireAstuce({ ...a, liens: [] }), "Sers avec des pois d'Angole ou un riz pilaf piment végétarien");
// Mots entiers seulement
assert.equal(nomDansTexte('Un crumble du painvert', 'Pain'), '');
// Toutes les astuces déjà en ligne : lire puis écrire ne change rien
const toutes = Object.values(data).filter(Array.isArray).flat().filter(r => r?.tip?.includes('[['));
assert.ok(toutes.length);
for (const r of toutes) assert.equal(ecrireAstuce(lireAstuce(r.tip)), r.tip.trim(), r.id);
console.log(`liens.js : tout est bon (${toutes.length} astuces avec liens relues)`);
