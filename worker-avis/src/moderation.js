// Zéro Chichi — tri automatique des avis (worker « avis »).
// Un commentaire est publié tout de suite, SAUF s'il contient :
//   - un lien web, une adresse mail ou un numéro de téléphone ;
//   - un mot ou une expression de la liste ci-dessous.
// Dans ces cas, il passe « en attente » et apparaît dans l'admin (onglet Avis).
//
// Pour ajouter un mot : l'écrire en minuscules, sans accents, dans la bonne catégorie.
// Les lettres doublées sont ignorées (« connard » attrape aussi « connnnard »),
// ainsi que les chiffres déguisés (« c0nn4rd ») et les points ou espaces glissés
// entre les lettres pour les mots de 6 lettres et plus (« s.a.l.o.p.e »).

// Mots entiers (jamais à l'intérieur d'un autre mot : « con » n'attrape pas « concombre »).
export const MOTS = {
  grossierete: [
    'con', 'cons', 'conne', 'connes', 'connard', 'connards', 'connasse', 'connasses',
    'salop', 'salope', 'salopes', 'salaud', 'salauds', 'salopard', 'salopards',
    'encule', 'encules', 'enculer', 'enculee', 'enfoire', 'enfoires', 'enfoiree',
    'putain', 'pute', 'putes', 'merde', 'merdique', 'chier', 'cul', 'couille', 'couilles',
    'bite', 'bites', 'niquer', 'nique', 'niquez', 'branleur', 'branleurs', 'branleuse',
    'pouffiasse', 'trouduc', 'abruti', 'abrutis', 'abrutie', 'cretin', 'cretins', 'cretine',
    'imbecile', 'imbeciles', 'debile', 'debiles', 'boloss', 'bouffon', 'bouffonne',
    'fdp', 'ntm', 'pd',
    'fuck', 'fucking', 'shit', 'bitch', 'asshole', 'cunt', 'slut', 'whore', 'bastard',
  ],
  haine: [
    'pede', 'pedes', 'gouine', 'gouines', 'tarlouze', 'tarlouzes', 'negre', 'negres', 'negresse',
    'bougnoule', 'bougnoules', 'youpin', 'youpins', 'bicot', 'bicots', 'chinetoque', 'niakoue',
    'nazi', 'nazis', 'hitler', 'nigger', 'nigga', 'faggot', 'retarded', 'mongolien', 'mongoliens',
  ],
  spam: [
    'casino', 'viagra', 'cialis', 'crypto', 'bitcoin', 'forex', 'onlyfans', 'whatsapp',
    'telegram', 'snapchat', 'tiktok', 'instagram', 'insta', 'gmail', 'hotmail', 'outlook',
    'arobase',
  ],
};

// Expressions de plusieurs mots (même règle : mots entiers).
export const EXPRESSIONS = {
  grossierete: ['ta gueule', 'ferme ta gueule', 'fils de pute', 'nique ta mere', 'va te faire', 'va chier', 'je m en fous'],
  menace: ['je vais te tuer', 'va crever', 'va mourir', 'creve charogne', 'tue toi', 'va te pendre', 'suicide toi', 'je sais ou tu habites'],
  spam: ['code promo', 'gagner de l argent', 'gagnez de l argent', 'argent facile', 'contactez moi', 'contacte moi',
    'ecrivez moi', 'ecris moi', 'suivez moi', 'abonnez vous', 'abonne toi', 'mon compte insta', 'lien en bio',
    'point com', 'point fr', 'dot com'],
};

// Expressions de cuisine (ou innocentes) retirées AVANT la recherche, pour éviter les fausses alertes.
export const EXCEPTIONS = [
  'cul de poule', 'culs de poule', 'cul de lampe', 'pet de nonne', 'pets de nonne',
  'con carne', 'chili con', 'pique nique', 'pique niques', 'piquenique',
  'tete de moine', 'cul sec', 'a cul', // « faire cul sec » : on laisse passer
];

// ── Détection des liens, adresses mail et téléphones ──────────────────────
const LIEN = /(https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|fr|net|org|io|be|ch|ca|eu|info|shop|store|xyz|ly|me|co|app|site|online|link)\b)/i;
const MAIL = /[a-z0-9._%+-]+\s*(@|\(at\)|\[at\])\s*[a-z0-9.-]+\.[a-z]{2,}/i;
// Téléphones français et internationaux : 06 12 34 56 78, 06.12.34.56.78, +33 6 12 34 56 78, 0612345678…
const TEL = /(\+\d{2,3}[\s.-]?\d|\b0\d)([\s.-]?\d{2}){4}\b/;

// ── Normalisation ─────────────────────────────────────────────────────────
const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '€': 'e', '!': 'i' };

// « c0nn4rd » → « connard », mais « 7g », « 70 g » ou « 1/2 » restent des quantités.
const QUANTITE = /^[\d.,/x×-]+[a-z°]{0,3}\.?$/;
function deguise(mot) {
  if (QUANTITE.test(mot) || !/[a-z]/.test(mot)) return mot;
  return mot.replace(/[013457@$€!]/g, c => LEET[c] ?? c);
}

function normaliser(texte) {
  return texte
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')       // accents
    .split(/\s+/).map(deguise).join(' ')                       // chiffres et symboles déguisés
    .replace(/[^a-z]+/g, ' ')                                 // tout le reste devient espace
    .replace(/([a-z])\1+/g, '$1')                             // lettres doublées
    .trim();
}
const compacte = t => t.replace(/([a-z])\1+/g, '$1');
const echapper = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Index préparé une seule fois au démarrage du worker.
const ENTREES = [];
for (const [cat, liste] of Object.entries(MOTS)) for (const m of liste) ENTREES.push({ cat, cle: compacte(m), brut: m });
for (const [cat, liste] of Object.entries(EXPRESSIONS)) for (const m of liste) ENTREES.push({ cat, cle: compacte(normaliser(m)), brut: m });
const MOTIFS = ENTREES.map(e => ({ ...e, re: new RegExp('(^| )' + echapper(e.cle) + '( |$)') }));
const EXC = EXCEPTIONS.map(x => new RegExp('(^| )' + echapper(compacte(normaliser(x))) + '( |$)', 'g'));

const LIBELLES = {
  lien: 'Lien détecté', mail: 'Adresse mail détectée', tel: 'Numéro de téléphone détecté',
  grossierete: 'Grossièreté détectée', haine: 'Propos haineux détectés', menace: 'Menace détectée', spam: 'Publicité détectée',
};

/**
 * Renvoie null si le commentaire peut être publié tout de suite,
 * sinon { motif, libelle, mot } pour l'afficher dans l'admin.
 * À appeler sur le texte ET sur le pseudo.
 */
export function aVerifier(texte) {
  if (!texte || !texte.trim()) return null;
  if (MAIL.test(texte)) return { motif: 'mail', libelle: LIBELLES.mail };
  if (LIEN.test(texte)) return { motif: 'lien', libelle: LIBELLES.lien };
  if (TEL.test(texte.replace(/[()]/g, ''))) return { motif: 'tel', libelle: LIBELLES.tel };

  // Lettres masquées par des étoiles : « p*tain », « m**de » → comparées à la liste.
  for (const brut of texte.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9*@$€!]+/)) {
    if (!brut.includes('*') || !/[a-z]/.test(brut)) continue;
    const forme = new RegExp('^' + deguise(brut).replace(/[^a-z*]/g, '').replace(/\*+/g, '[a-z]{1,3}') + '$');
    const e = ENTREES.find(x => !x.cle.includes(' ') && x.cle.length >= 4 && forme.test(x.brut));
    if (e) return { motif: e.cat, libelle: LIBELLES[e.cat], mot: e.brut };
  }

  let t = normaliser(texte);
  for (const re of EXC) t = t.replace(re, ' ');
  t = ' ' + t.replace(/\s+/g, ' ').trim() + ' ';
  const colle = t.replace(/ /g, ''); // « s a l o p e » → « salope »

  for (const e of MOTIFS) {
    if (e.re.test(t.trim()) || (e.cle.length >= 6 && !e.cle.includes(' ') && colle.includes(e.cle))) {
      return { motif: e.cat, libelle: LIBELLES[e.cat], mot: e.brut };
    }
  }
  return null;
}
