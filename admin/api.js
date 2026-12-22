// Appels au relais Cloudflare (worker-admin/). Le code d'accès est gardé sur le téléphone.
// L'app est servie par le relais lui-même : même adresse. En développement local, on vise le relais en ligne.
export const RELAIS = location.hostname.endsWith('workers.dev') ? '' : 'https://zc-admin.philbass.workers.dev';
// Illustrations publiées : celles du site de Zéro Chichi.
export const SITE = 'https://zero-chichi.com/';
// Service des avis (worker-avis/), appelé directement avec le même code d'accès.
export const AVIS = import.meta.env.VITE_AVIS_API || 'https://avis.philbass.workers.dev'; // VITE_AVIS_API : service local pour les essais
const CLE_CODE = 'zca:code';
export const DEMO = new URLSearchParams(location.search).has('demo');

export const lireCode = () => { try { return localStorage.getItem(CLE_CODE) || ''; } catch { return ''; } };
export const garderCode = c => { try { c ? localStorage.setItem(CLE_CODE, c) : localStorage.removeItem(CLE_CODE); } catch { /* stockage indisponible */ } };

async function appel(chemin, body, code = lireCode(), delai = 0) {
  let res;
  // delai (ms) : au-delà, on arrête d'attendre et on le dit, au lieu de tourner sans fin.
  const stop = delai ? new AbortController() : null;
  const minuteur = stop && setTimeout(() => stop.abort(), delai);
  try {
    res = await fetch(RELAIS + chemin, {
      method: body ? 'POST' : 'GET',
      headers: { 'X-Admin-Code': code, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
      signal: stop?.signal,
    });
  } catch {
    if (stop?.signal.aborted) throw Object.assign(new Error('Pas de réponse au bout d\'une minute. L\'envoi est peut-être quand même passé : regarde la liste avant de réessayer.'), { delai: true });
    throw new Error('Pas de connexion au relais. Vérifie le réseau et réessaie.');
  } finally {
    if (minuteur) clearTimeout(minuteur);
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.erreur || `Erreur ${res.status}`), { status: res.status });
  return json;
}

async function appelAvis(chemin, body) {
  let res;
  try {
    res = await fetch(AVIS + chemin, {
      method: body ? 'POST' : 'GET',
      headers: { 'X-Admin-Code': lireCode(), ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Pas de connexion au service des avis. Vérifie le réseau et réessaie.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.erreur || `Erreur ${res.status}`), { status: res.status });
  return json;
}

/* ── Mode démonstration (?demo) : aucune clé, aucun envoi ─────────────── */
const pause = ms => new Promise(ok => setTimeout(ok, ms));
const DEMO_RECETTE = {
  id: 'blaff-de-poisson', name: 'Blaff de poisson', cats: ['Plats'], t: 35, p: 4, wait: [30, 'de marinade'],
  ing: [[1, 'kg', 'poissons entiers (vivaneau, daurade) écaillés et vidés'], [3, '', 'citrons verts'], [2, 'gousses', 'ail'],
    [2, 'branches', 'cive'], [1, '', 'oignon'], [2, 'branches', 'thym'], [2, '', "feuilles de bois d'Inde"], [1, '', 'piment entier'], ['', '', 'sel, poivre']],
  steps: ['Coupe le poisson en tronçons. Fais-le mariner 30 min avec le jus de 2 citrons et une gousse d\'ail écrasée.',
    'Porte à ébullition 1 l d\'eau avec l\'oignon, la cive, le thym, le bois d\'Inde, l\'ail restant et le piment entier, sans le percer.',
    'Plonge le poisson et cuis 8 à 10 min à frémissement.', 'Ajoute le jus du dernier citron. Sers dans des assiettes creuses avec le bouillon.'],
  tip: 'Garde le piment entier : il parfume sans brûler. Sers avec du riz blanc.',
};
const DEMO_AVIS = [
  { id: 1, recette: 'blanc-manger-coco', note: 2, pseudo: 'Juju', texte: 'Pas pris chez moi… meilleure version sur mon blog www.exemple.fr', statut: 'en_attente', alerte: 'En attente · lien détecté', signalements: 0, utile: 0 },
  { id: 2, recette: 'financiers', note: 1, pseudo: 'Max', texte: 'Recette de m*rde, rien n’a levé.', statut: 'en_attente', alerte: 'En attente · grossièreté détectée', signalements: 0, utile: 0 },
  { id: 3, recette: 'pizza-pesto-saumon', note: 4, pseudo: 'Karim', texte: 'Bonne idée, mais le saumon cuit trop vite : je l’ajoute à la sortie du four.', statut: 'publie', alerte: 'Signalé 1 fois · toujours visible', signalements: 1, utile: 2 },
  { id: 4, recette: 'crepes', note: 5, pseudo: 'Léa', texte: 'La pâte sans grumeaux du premier coup, merci !', statut: 'publie', alerte: '', signalements: 0, utile: 4 },
].map(a => ({ ...a, date: new Date(Date.now() - a.id * 5e6).toISOString() }));
const demo = {
  async avis(vue) {
    await pause(400);
    const l = DEMO_AVIS.filter(a => vue === 'publies' ? a.statut === 'publie' && !a.signalements : vue === 'refuses' ? a.statut === 'refuse' : a.statut === 'en_attente' || a.signalements);
    return { avis: l, aRelire: DEMO_AVIS.filter(a => a.statut === 'en_attente' || a.signalements).length };
  },
  async decision({ id, action }) {
    await pause(300);
    const a = DEMO_AVIS.find(x => x.id === id);
    if (a) Object.assign(a, { statut: action === 'publier' || action === 'garder' ? 'publie' : 'refuse', signalements: 0, alerte: '' });
    return { ok: true };
  },
  async etat() {
    const { RECIPES } = await import('../src/data.js');
    const j = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    const futures = [['pain-perdu', 'Pain perdu', 1], ['fondue-savoyarde', 'Fondue savoyarde', 4], ['papillotes-saumon-poireaux', 'Papillotes de saumon aux poireaux', 6], ['veloute-chataignes', 'Velouté de châtaignes', 8], ['sables-noel', 'Sablés de Noël', 11]]
      .map(([id, name, n]) => ({ id, name, added: j(n), img: id + '.webp', cats: ['Plats'] }));
    return { recettes: [...RECIPES.filter(r => !futures.some(f => f.id === r.id)).map(r => ({ id: r.id, name: r.name, added: r.added, img: r.img, cats: r.cats })), ...futures] };
  },
  async former() { await pause(1800); return { recette: { ...DEMO_RECETTE }, remarques: 'Temps de cuisson estimé : la source ne le précisait pas.' }; },
  async illustrer() {
    await pause(1500);
    const blob = await (await fetch(SITE + 'assets/illus/blaff-poisson.webp')).blob();
    const data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(blob); });
    return { type: 'image/webp', data, demo: true };
  },
  async publier({ recette }) { await pause(1200); return { id: recette.id, added: recette.added, commit: 'demo' }; },
  async recette(id) {
    await pause(500);
    const { RECIPES } = await import('../src/data.js');
    const r = RECIPES.find(x => x.id === id);
    if (r) return { recette: JSON.parse(JSON.stringify(r)) };
    const e = (await demo.etat()).recettes.find(x => x.id === id);
    return { recette: { ...DEMO_RECETTE, id, name: e?.name || DEMO_RECETTE.name, added: e?.added, img: e?.img } };
  },
  async repliques() {
    await pause(400);
    if (!demo._rq) { const m = await import('../src/repliques.js'); demo._rq = { calendrier: { ...m.CALENDRIER }, reserve: [...(m.RESERVE || [])] }; }
    return demo._rq;
  },
  async replique(body) {
    await pause(900);
    const { ajouterReplique } = await import('../src/repliquesFichier.js');
    const avant = await demo.repliques();
    const i = Array.isArray(body.origine) ? avant.reserve.findIndex(p => p[0] === body.origine[0] && p[1] === body.origine[1]) : -1;
    const apres = ajouterReplique(avant, { ...body, depuisReserve: i >= 0 ? i : null });
    demo._rq = { calendrier: apres.calendrier, reserve: apres.reserve };
    return { ...demo._rq, remplacee: apres.remplacee, commit: 'demo' };
  },
  async corriger({ recette, image }) { await pause(1200); return { id: recette.id, added: recette.added, img: image ? recette.id + '-demo.webp' : recette.img, commit: 'demo' }; },
};

export const api = DEMO ? demo : {
  etat: code => appel('/etat', null, code),
  former: body => appel('/former', body),
  illustrer: body => appel('/illustrer', body),
  publier: body => appel('/publier', body),
  recette: id => appel('/recette?id=' + encodeURIComponent(id)),
  corriger: body => appel('/corriger', body),
  repliques: () => appel('/repliques'),
  replique: body => appel('/replique', body, undefined, 60000),
  avis: vue => appelAvis('/admin/avis?vue=' + encodeURIComponent(vue)),
  decision: body => appelAvis('/admin/decision', body),
};
