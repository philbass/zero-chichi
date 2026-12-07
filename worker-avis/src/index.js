// Avis Zéro Chichi : notes (1 à 5) et commentaires sur les recettes du catalogue.
//
// Public (l'app) :
//   GET  /moyennes                       → { r: { <recette>: [moyenne, nombre] } }     (toutes les recettes d'un coup)
//   GET  /recette/<id>?a=<appareil>      → note, répartition, commentaires publiés, avis et votes de cet appareil
//   POST /avis     { recette, appareil, note, pseudo, texte }   → { statut, libelle }  (crée ou remplace l'avis de l'appareil)
//   POST /retirer  { recette, appareil }                         → supprime l'avis de l'appareil
//   POST /utile    { avis, appareil }                            → bascule « Utile »
//   POST /signaler { avis, appareil }                            → un signalement par appareil ; masqué au 3e
// Admin (en-tête X-Admin-Code = secret ADMIN_CODE) :
//   GET  /admin/avis?vue=a-relire|publies|refuses
//   POST /admin/decision { id, action: publier | refuser | garder | retirer }
//
// Publication automatique, sauf si le tri (moderation.js) trouve un lien, une adresse, un numéro ou un mot
// interdit : l'avis passe « en_attente » et n'apparaît qu'après « Publier » dans l'admin.
import { aVerifier } from './moderation.js';

const ORIGINS = ['https://zero-chichi.com', 'https://www.zero-chichi.com', 'https://philbass.github.io', 'https://zero-chichi-app.pages.dev',
  'https://zc-admin.philbass.workers.dev', 'http://localhost:5173', 'http://localhost:4173', 'http://localhost:5174', 'http://localhost:4174'];
const SEUIL_MASQUE = 3;       // signalements avant masquage automatique
const MAX_TEXTE = 300;
const MAX_PSEUDO = 30;
const MAX_ENVOIS_HEURE = 20;  // envois d'avis par adresse et par heure
const RE_RECETTE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const RE_APPAREIL = /^[A-Za-z0-9-]{16,64}$/;
const COMPTE = "statut IN ('publie','masque')"; // avis dont la note compte dans la moyenne

const cors = req => {
  const o = req.headers.get('Origin');
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Code',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
};
const json = (req, body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(req), ...extra } });
const erreur = (req, msg, status = 400) => json(req, { erreur: msg }, status);
const maintenant = () => new Date().toISOString();
// eslint-disable-next-line no-control-regex -- on retire justement les caractères de contrôle
const propre = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\s+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);

async function corps(req) {
  try { const b = await req.json(); return b && typeof b === 'object' ? b : null; } catch { return null; }
}

/** Comparaison à temps constant du code admin. */
function memeCode(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !b) return false;
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}

/** Empreinte de l'adresse du jour (jamais l'adresse elle-même) pour limiter les envois. */
async function empreinte(req) {
  const ip = req.headers.get('CF-Connecting-IP') || 'inconnue';
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('zc-avis|' + new Date().toISOString().slice(0, 10) + '|' + ip)));
  return [...h.slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Recalcule les moyennes de toutes les recettes (une seule ligne lue ensuite par l'app). */
async function majResume(env) {
  const { results } = await env.DB.prepare(`SELECT recette, ROUND(AVG(note), 1) AS m, COUNT(*) AS n FROM avis WHERE ${COMPTE} GROUP BY recette`).all();
  const r = {};
  for (const x of results) r[x.recette] = [x.m, x.n];
  await env.DB.prepare('INSERT INTO resume (cle, json) VALUES (?, ?) ON CONFLICT (cle) DO UPDATE SET json = excluded.json')
    .bind('moyennes', JSON.stringify(r)).run();
}

const LIBELLE_STATUT = {
  publie: 'En ligne',
  en_attente: 'Ton commentaire sera relu avant d’apparaître.',
};

/* ── Routes publiques ─────────────────────────────────────────────────── */

async function moyennes(req, env) {
  const row = await env.DB.prepare('SELECT json FROM resume WHERE cle = ?').bind('moyennes').first();
  return json(req, { r: row ? JSON.parse(row.json) : {} }, 200, { 'Cache-Control': 'public, max-age=300' });
}

async function recette(req, env, id, appareil) {
  if (!RE_RECETTE.test(id)) return erreur(req, 'recette');
  const { results } = await env.DB.prepare('SELECT id, appareil, note, pseudo, texte, statut, utile, cree, modifie FROM avis WHERE recette = ?').bind(id).all();
  const comptes = results.filter(x => x.statut === 'publie' || x.statut === 'masque');
  const rep = [0, 0, 0, 0, 0];
  for (const x of comptes) rep[x.note - 1]++;
  const n = comptes.length;
  const moyenne = n ? Math.round((comptes.reduce((s, x) => s + x.note, 0) / n) * 10) / 10 : null;
  const commentaires = results
    .filter(x => x.statut === 'publie' && x.texte)
    .sort((a, b) => b.utile - a.utile || (b.modifie > a.modifie ? 1 : -1))
    .slice(0, 100)
    .map(x => ({ id: x.id, note: x.note, pseudo: x.pseudo, texte: x.texte, utile: x.utile, date: x.modifie }));
  let moi = null, votes = { u: [], s: [] };
  if (appareil && RE_APPAREIL.test(appareil)) {
    const m = results.find(x => x.appareil === appareil);
    if (m) moi = { id: m.id, note: m.note, pseudo: m.pseudo, texte: m.texte, statut: m.statut };
    if (results.length) {
      const v = await env.DB.prepare('SELECT v.avis, v.type FROM votes v JOIN avis a ON a.id = v.avis WHERE v.appareil = ? AND a.recette = ?').bind(appareil, id).all();
      for (const x of v.results) (votes[x.type] ||= []).push(x.avis);
    }
  }
  return json(req, { moyenne, n, repartition: rep, commentaires, total: commentaires.length, moi, votes });
}

async function envoyer(req, env) {
  const b = await corps(req);
  if (!b) return erreur(req, 'Demande illisible.');
  const recetteId = String(b.recette || ''), appareil = String(b.appareil || '');
  const note = Number(b.note);
  if (!RE_RECETTE.test(recetteId) || !RE_APPAREIL.test(appareil)) return erreur(req, 'Demande incomplète.');
  if (!Number.isInteger(note) || note < 1 || note > 5) return erreur(req, 'Choisis une note de 1 à 5 étoiles.');
  const texte = propre(b.texte, MAX_TEXTE);
  let pseudo = propre(b.pseudo, MAX_PSEUDO).replace(/\n/g, ' ');
  if (texte && pseudo.length < 2) return erreur(req, 'Indique ton prénom ou un pseudo (2 lettres au moins).');
  if (!texte) pseudo = '';

  // Frein aux abus : 20 envois par heure et par adresse.
  const cle = await empreinte(req);
  const t = Math.floor(Date.now() / 1000);
  const deja = await env.DB.prepare('SELECT COUNT(*) AS n FROM envois WHERE cle = ? AND t > ?').bind(cle, t - 3600).first();
  if (deja.n >= MAX_ENVOIS_HEURE) return erreur(req, 'Trop d’avis envoyés en peu de temps. Réessaie dans un moment.', 429);

  const avant = await env.DB.prepare('SELECT id, texte, pseudo, statut FROM avis WHERE recette = ? AND appareil = ?').bind(recetteId, appareil).first();
  const verif = texte ? (aVerifier(texte) || aVerifier(pseudo)) : null;
  let statut = 'publie', motif = '', mot = '';
  if (verif) { statut = 'en_attente'; motif = verif.motif; mot = verif.mot || ''; }
  else if (texte && avant?.statut === 'refuse') { statut = 'en_attente'; motif = 'deja_refuse'; }
  const texteChange = !avant || avant.texte !== texte || avant.pseudo !== pseudo;
  const ts = maintenant();

  await env.DB.batch([
    env.DB.prepare(`INSERT INTO avis (recette, appareil, note, pseudo, texte, statut, motif, mot, signalements, utile, cree, modifie)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 0, 0, ?9, ?9)
      ON CONFLICT (recette, appareil) DO UPDATE SET note = ?3, pseudo = ?4, texte = ?5, statut = ?6, motif = ?7, mot = ?8,
        signalements = CASE WHEN ?10 THEN 0 ELSE signalements END, modifie = CASE WHEN ?10 THEN ?9 ELSE modifie END`)
      .bind(recetteId, appareil, note, pseudo, texte, statut, motif, mot, ts, texteChange ? 1 : 0),
    env.DB.prepare('INSERT INTO envois (cle, t) VALUES (?, ?)').bind(cle, t),
    env.DB.prepare('DELETE FROM envois WHERE t < ?').bind(t - 86400),
  ]);
  if (texteChange && avant) await env.DB.prepare("DELETE FROM votes WHERE avis = ? AND type = 's'").bind(avant.id).run();
  await majResume(env);
  return json(req, { statut, libelle: LIBELLE_STATUT[statut] });
}

async function retirer(req, env) {
  const b = await corps(req);
  if (!b || !RE_RECETTE.test(String(b.recette || '')) || !RE_APPAREIL.test(String(b.appareil || ''))) return erreur(req, 'Demande incomplète.');
  const a = await env.DB.prepare('SELECT id FROM avis WHERE recette = ? AND appareil = ?').bind(b.recette, b.appareil).first();
  if (a) {
    await env.DB.batch([env.DB.prepare('DELETE FROM avis WHERE id = ?').bind(a.id), env.DB.prepare('DELETE FROM votes WHERE avis = ?').bind(a.id)]);
    await majResume(env);
  }
  return json(req, { ok: true });
}

async function voter(req, env, type) {
  const b = await corps(req);
  const id = Number(b?.avis), appareil = String(b?.appareil || '');
  if (!Number.isInteger(id) || !RE_APPAREIL.test(appareil)) return erreur(req, 'Demande incomplète.');
  const a = await env.DB.prepare('SELECT id, appareil, statut, utile, signalements FROM avis WHERE id = ?').bind(id).first();
  if (!a) return erreur(req, 'Avis introuvable.', 404);
  if (a.appareil === appareil) return erreur(req, 'C’est ton propre avis.');
  const deja = await env.DB.prepare('SELECT 1 FROM votes WHERE avis = ? AND appareil = ? AND type = ?').bind(id, appareil, type).first();

  if (type === 'u') { // « Utile » : bascule
    await env.DB.batch(deja
      ? [env.DB.prepare("DELETE FROM votes WHERE avis = ? AND appareil = ? AND type = 'u'").bind(id, appareil), env.DB.prepare('UPDATE avis SET utile = MAX(0, utile - 1) WHERE id = ?').bind(id)]
      : [env.DB.prepare("INSERT INTO votes (avis, appareil, type) VALUES (?, ?, 'u')").bind(id, appareil), env.DB.prepare('UPDATE avis SET utile = utile + 1 WHERE id = ?').bind(id)]);
    return json(req, { utile: Math.max(0, a.utile + (deja ? -1 : 1)), moi: !deja });
  }
  // Signalement : une fois par appareil ; masqué automatiquement au 3e.
  if (!deja) {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO votes (avis, appareil, type) VALUES (?, ?, 's')").bind(id, appareil),
      env.DB.prepare(`UPDATE avis SET signalements = signalements + 1,
        statut = CASE WHEN statut = 'publie' AND signalements + 1 >= ${SEUIL_MASQUE} THEN 'masque' ELSE statut END WHERE id = ?`).bind(id),
    ]);
  }
  return json(req, { ok: true });
}

/* ── Admin ────────────────────────────────────────────────────────────── */

const MOTIFS = {
  lien: 'Lien détecté', mail: 'Adresse mail détectée', tel: 'Numéro de téléphone détecté',
  grossierete: 'Grossièreté détectée', haine: 'Propos haineux détectés', menace: 'Menace détectée', spam: 'Publicité détectée',
  deja_refuse: 'Nouvelle version d’un avis refusé',
};

async function adminListe(req, env, vue) {
  const where = vue === 'publies' ? "statut = 'publie' AND texte != ''"
    : vue === 'refuses' ? "statut = 'refuse'"
    : "statut IN ('en_attente', 'masque') OR (statut = 'publie' AND signalements > 0)";
  const { results } = await env.DB.prepare(`SELECT id, recette, note, pseudo, texte, statut, motif, mot, signalements, utile, modifie
    FROM avis WHERE ${where} ORDER BY modifie DESC LIMIT 200`).all();
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM avis WHERE statut IN ('en_attente', 'masque') OR (statut = 'publie' AND signalements > 0)").first();
  const avis = results.map(x => {
    let alerte = '';
    if (x.statut === 'en_attente') alerte = 'En attente · ' + (MOTIFS[x.motif] || 'à vérifier').toLowerCase();
    else if (x.statut === 'masque') alerte = `Masqué · signalé ${x.signalements} fois`;
    else if (x.signalements > 0) alerte = `Signalé ${x.signalements} fois · toujours visible`;
    return { ...x, alerte, date: x.modifie };
  });
  return json(req, { avis, aRelire: c.n });
}

async function adminDecision(req, env) {
  const b = await corps(req);
  const id = Number(b?.id), action = String(b?.action || '');
  if (!Number.isInteger(id) || !['publier', 'refuser', 'garder', 'retirer'].includes(action)) return erreur(req, 'Demande incomplète.');
  const a = await env.DB.prepare('SELECT id FROM avis WHERE id = ?').bind(id).first();
  if (!a) return erreur(req, 'Avis introuvable.', 404);
  const statut = action === 'publier' || action === 'garder' ? 'publie' : 'refuse';
  // Gardé ou publié : les signalements repartent de zéro (les mêmes téléphones ne peuvent pas re-signaler).
  await env.DB.prepare("UPDATE avis SET statut = ?, signalements = CASE WHEN ? = 'publie' THEN 0 ELSE signalements END, motif = CASE WHEN ? = 'publie' THEN '' ELSE motif END WHERE id = ?")
    .bind(statut, statut, statut, id).run();
  await majResume(env);
  return json(req, { ok: true, statut });
}

/* ── Aiguillage ───────────────────────────────────────────────────────── */

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    try {
      if (p.startsWith('/admin/')) {
        if (!memeCode(req.headers.get('X-Admin-Code') || '', env.ADMIN_CODE)) return erreur(req, 'Code d’accès refusé.', 401);
        if (req.method === 'GET' && p === '/admin/avis') return adminListe(req, env, url.searchParams.get('vue') || 'a-relire');
        if (req.method === 'POST' && p === '/admin/decision') return adminDecision(req, env);
        return erreur(req, 'Adresse inconnue.', 404);
      }
      if (req.method === 'GET' && p === '/moyennes') return moyennes(req, env);
      if (req.method === 'GET' && p.startsWith('/recette/')) return recette(req, env, decodeURIComponent(p.slice(9)), url.searchParams.get('a'));
      if (req.method === 'POST' && p === '/avis') return envoyer(req, env);
      if (req.method === 'POST' && p === '/retirer') return retirer(req, env);
      if (req.method === 'POST' && p === '/utile') return voter(req, env, 'u');
      if (req.method === 'POST' && p === '/signaler') return voter(req, env, 's');
      if (req.method === 'GET' && p === '/') return json(req, { service: 'Avis Zéro Chichi' });
      return erreur(req, 'Adresse inconnue.', 404);
    } catch (e) {
      console.error(e);
      return erreur(req, 'Le service des avis a un souci. Réessaie plus tard.', 500);
    }
  },
};
