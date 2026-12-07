// Avis (notes et commentaires) : échanges avec le service Cloudflare (dossier worker-avis/).
// Tout est gardé aussi sur le téléphone, pour afficher les dernières notes connues hors connexion.
// Si le service ne répond pas, l'app continue normalement : les avis sont simplement absents.
import { useEffect, useState, useSyncExternalStore } from 'react';

export const AVIS_API = import.meta.env.VITE_AVIS_API || 'https://avis.philbass.workers.dev'; // VITE_AVIS_API : service local pour les essais
export const NOTE_MIN_AFFICHEE = 3; // une moyenne ne s'affiche qu'à partir de 3 notes
const DELAI = 6000;
const FRAIS = 10 * 60 * 1000; // moyennes rechargées au plus toutes les 10 min

const lire = (k, d) => { try { const v = localStorage.getItem('zc:' + k); return v ? JSON.parse(v) : d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem('zc:' + k, JSON.stringify(v)); } catch { /* stockage plein ou indisponible */ } };

/** Identifiant aléatoire de ce téléphone (une note par recette et par téléphone). Aucune donnée personnelle. */
export function appareil() {
  let id = lire('appareil', '');
  if (!/^[A-Za-z0-9-]{16,64}$/.test(id)) {
    id = (crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')).replace(/[^A-Za-z0-9-]/g, '');
    ecrire('appareil', id);
  }
  return id;
}
export const pseudoGarde = () => lire('pseudo', '');
export const garderPseudo = p => ecrire('pseudo', p);

async function appel(chemin, body) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), DELAI);
  try {
    const res = await fetch(AVIS_API + chemin, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body && JSON.stringify(body),
      signal: ctl.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.erreur || 'Le service des avis ne répond pas. Réessaie plus tard.');
    return json;
  } catch (e) {
    if (e.name === 'AbortError' || e instanceof TypeError) throw new Error('Pas de connexion. Réessaie quand tu auras du réseau.');
    throw e;
  } finally { clearTimeout(t); }
}

/* ── Moyennes de toutes les recettes (pastilles des listes, tri « Mieux notées ») ── */
let moy = lire('moyennes', { t: 0, r: {} });
const abonnes = new Set();
const changer = m => { moy = m; ecrire('moyennes', m); abonnes.forEach(f => f()); };
let enCours = null;
export function chargerMoyennes(force = false) {
  if (enCours || (!force && Date.now() - moy.t < FRAIS)) return enCours;
  enCours = appel('/moyennes')
    .then(j => changer({ t: Date.now(), r: j.r || {} }))
    .catch(() => {})
    .finally(() => { enCours = null; });
  return enCours;
}
/** { <id>: [moyenne, nombre] } — mis à jour tout seul. */
export function useMoyennes() {
  const m = useSyncExternalStore(f => { abonnes.add(f); return () => abonnes.delete(f); }, () => moy);
  useEffect(() => { chargerMoyennes(); }, []);
  return m.r;
}
/** Moyenne affichable (assez de notes) ou null. */
export const noteAffichee = (r, id) => { const x = r?.[id]; return x && x[1] >= NOTE_MIN_AFFICHEE ? x : null; };
export const fmtNote = m => (Math.round(m * 10) / 10).toFixed(1).replace('.', ',');

/* ── Avis d'une recette ─────────────────────────────────────────────── */
const cacheRecette = id => lire('avis:' + id, null);
export const avisEnCache = id => cacheRecette(id);
const ecouteurs = new Set();
/** Après un envoi (feuille « Donner mon avis »), la section Avis de la recette se recharge. */
export const avisChange = () => { ecouteurs.forEach(f => f()); chargerMoyennes(true); };
export function useAvisRecette(id) {
  const [etat, setEtat] = useState(() => ({ id, data: cacheRecette(id), charge: false, erreur: '' }));
  const [tour, setTour] = useState(0);
  useEffect(() => { const f = () => setTour(t => t + 1); ecouteurs.add(f); return () => { ecouteurs.delete(f); }; }, []);
  if (etat.id !== id) setEtat({ id, data: cacheRecette(id), charge: false, erreur: '' }); // autre recette ouverte
  useEffect(() => {
    let vivant = true;
    appel('/recette/' + encodeURIComponent(id) + '?a=' + appareil())
      .then(data => {
        if (!vivant) return;
        ecrire('avis:' + id, data);
        setEtat({ id, data, charge: true, erreur: '' });
      })
      .catch(e => { if (vivant) setEtat(s => ({ ...s, charge: true, erreur: e.message })); });
    return () => { vivant = false; };
  }, [id, tour]);
  const recharger = () => { setTour(t => t + 1); chargerMoyennes(true); };
  // Mise à jour locale immédiate (Utile, signalement) sans attendre le serveur.
  const modifier = f => setEtat(s => (s.data ? { ...s, data: f(s.data) } : s));
  return { ...etat, recharger, modifier };
}

export const envoyerAvis = ({ recette, note, pseudo, texte }) => appel('/avis', { recette, appareil: appareil(), note, pseudo, texte });
export const retirerAvis = recette => appel('/retirer', { recette, appareil: appareil() });
export const basculerUtile = avis => appel('/utile', { avis, appareil: appareil() });
export const signalerAvis = avis => appel('/signaler', { avis, appareil: appareil() });
