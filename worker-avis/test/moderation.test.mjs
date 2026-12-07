import { aVerifier } from '../src/moderation.js';

const doiventPasser = [
  'Faits avec les enfants, découpés en étoiles. Pâte facile à étaler.',
  'Monter les blancs dans un cul-de-poule bien propre, c’est la clé.',
  'Super avec un chili con carne la veille, on a fini les restes.',
  'Parfait pour un pique-nique au bord de l’eau.',
  'Les pets de nonne de ma grand-mère, enfin retrouvés !',
  'J’ai ajouté du concombre et des concassées de tomates.',
  'Recette particulièrement réussie, la cuillère tient debout.',
  'Un pain bâtard bien croustillant pour accompagner.',
  'Les baisers de dame ont fondu dans la bouche.',
  'Cuisson 180 °C pendant 25 min, 4 personnes, 200 g de farine.',
  'Note : 5/5, testé le 12.12.2026 à 19 h 30.',
  'Un peu trop sucré à mon goût, je mettrai 80 g la prochaine fois.',
  'Ma fille a adoré, une recette au top, merci !',
  'Le saumon cuit trop vite : je l’ajoute à la sortie du four.',
  'Ma recette est nulle part ailleurs aussi simple.',
  'J’ai utilisé de la crème fraîche d’Isigny, un régal.',
  'La pâte doit reposer 1 h, sinon elle colle.',
  'Avec une compote, c’est encore meilleur.',
  'Ça m’a pris 45 minutes en tout, conforme à l’annonce.',
  'Délicieux avec un coulis de fruits rouges.',
  'Ajoute 7g de levure et 70g de beurre.',
  'Note : *****, à refaire ! Un 5* mérité.',
  '5 c. à s. de sucre, 1/2 cc de sel, 2 x 50 cl de lait.',
  'Cuit 10 min à 180°C, pour 4 pers.',
];
const doiventBloquer = [
  'Recette de merde, rien n’a marché',
  'Quel connnnard a écrit ça',
  'c0nn4rd',
  'p*t4in c’est raté',
  'Quel 3nfoiré',
  'Recette de m*rde',
  'Espèce de s.a.l.o.p.e',
  'Ferme ta gueule',
  'Meilleure version sur www.exemple.fr',
  'Va voir monblog.com',
  'Écrivez-moi : lea@exemple.fr',
  'Appelle-moi au 06 12 34 56 78',
  'Mon numéro : +33 6 12 34 56 78',
  'Gagnez de l’argent facile avec la crypto',
  'Code promo dans mon insta',
  'Je vais te tuer',
  'tu es un abruti',
  'Ajoutez-moi sur WhatsApp',
  'C’est vraiment une recette de con',
];

let ok = 0, ko = 0;
for (const t of doiventPasser) { const r = aVerifier(t); if (r) { ko++; console.log('FAUSSE ALERTE :', t, '→', r); } else ok++; }
for (const t of doiventBloquer) { const r = aVerifier(t); if (!r) { ko++; console.log('RATÉ :', t); } else { ok++; console.log('  retenu :', t, '→', r.libelle, r.mot ? '(' + r.mot + ')' : ''); } }
console.log(`\n${ok} réussis, ${ko} échecs`);
process.exit(ko ? 1 : 0);
