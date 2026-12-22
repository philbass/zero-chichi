// Zéro Chichi Admin : ajouter une recette (photo + texte → Claude → illustration → aperçu → publication).
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, DEMO, SITE, lireCode, garderCode } from './api.js';
import { promptIllustration } from './illus.js';
import { ChampAstuce } from './LiensAstuce.jsx';
import { lireAstuce, ecrireAstuce } from './liens.js';
import { CarteRepliques, ListeRepliques, FormReplique } from './Repliques.jsx';
import { prepareIllustration, blobToDataUrl } from '../src/imageTools.js';
import { macros } from '../src/nutrition.js';
import { seasonsOf, SEASON_LABEL } from '../src/season.js';
import { fmtT, waitLabel, ingredientToLine, parseIngredient, today } from '../src/lib.js';

const ILLUS = SITE + 'assets/illus/';
// Mêmes catégories que CATS dans src/data.js (recopiées pour ne pas charger toutes les recettes).
const CATS = ['Apéro', 'Cakes', 'Entrées', 'Soupe', 'Plats', 'Viandes', 'Pâtes', 'Tartes salées', 'Accompagnement', 'Sauces', 'Pain', 'Desserts'];
const CLE_BROUILLON = 'zca:brouillon';
const CLE_EDITION = 'zca:edition'; // correction d'une recette existante, gardée à part du brouillon
const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MOIS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS_PUBLI = [1, 3, 5]; // lundi, mercredi, vendredi

const dateDe = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const isoDe = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const jolieDate = (iso, annee = true) => {
  const d = dateDe(iso);
  return `${JOURS[d.getDay()]} ${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}${annee && d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
};

/** Premier lundi, mercredi ou vendredi libre après la dernière recette programmée. */
function prochainCreneau(recettes) {
  const auj = today();
  const prises = new Set(recettes.map(r => r.added).filter(Boolean));
  const futures = [...prises].filter(d => d > auj).sort();
  const d = dateDe(futures.length ? futures[futures.length - 1] : auj);
  for (let i = 0; i < 400; i++) {
    d.setDate(d.getDate() + 1);
    if (JOURS_PUBLI.includes(d.getDay()) && !prises.has(isoDe(d))) return isoDe(d);
  }
  return auj;
}

const b64EnBlob = (b64, type) => new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type });
const sansEntete = dataUrl => String(dataUrl).split(',')[1];

/** Photo du téléphone → JPEG de 1600 px au plus, en base64 (assez pour lire une page de livre). */
async function reduirePhoto(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  bmp.close?.();
  const url = cv.toDataURL('image/jpeg', 0.85);
  return { type: 'image/jpeg', data: sansEntete(url), url };
}

const lireBrouillon = (cle = CLE_BROUILLON) => { try { return JSON.parse(localStorage.getItem(cle)) || null; } catch { return null; } };
const garderBrouillon = (b, cle = CLE_BROUILLON) => { try { b ? localStorage.setItem(cle, JSON.stringify(b)) : localStorage.removeItem(cle); } catch { /* plein : on garde en mémoire seulement */ } };
const estEnLigne = r => !r.added || r.added <= today();
const VIDE = { texte: '', note: '', photos: [], recette: null, remarques: '', image: null, essaiIllus: 0, quand: 'creneau', date: '' };

/* ── Petits éléments ──────────────────────────────────────────────────── */
const Ico = ({ d, size = 22, sw = 2.2, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const I = {
  back: <path d="M15 5l-7 7 7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></>,
  spark: <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />,
  check: <path d="M5 12l5 5 9-10" />,
  redo: <path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" />,
  pen: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  upload: <path d="M12 16V4M6 10l6-6 6 6M5 20h14" />,
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  cal: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  list: <path d="M4 5h16M4 12h16M4 19h10" />,
  chat: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></>,
};

export const Logo = ({ size = 48 }) => (
  <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
    <defs><clipPath id="zca-c"><circle cx="256" cy="256" r="240" /></clipPath></defs>
    <circle cx="256" cy="256" r="240" fill="#1F3A2E" />
    <g transform="translate(56 4) scale(.78)" fill="#F2A541">
      <circle cx="256" cy="160" r="36" fill="none" stroke="#F2A541" strokeWidth="22" />
      <rect x="116" y="230" width="280" height="34" rx="14" /><rect x="135" y="250" width="242" height="142" rx="26" />
      <rect x="80" y="295" width="60" height="26" rx="13" /><rect x="372" y="295" width="60" height="26" rx="13" />
    </g>
    <rect x="0" y="350" width="512" height="162" fill="#F2A541" clipPath="url(#zca-c)" />
    <text x="256" y="442" textAnchor="middle" fontFamily="Figtree, sans-serif" fontWeight="800" fontSize="78" letterSpacing="6" fill="#1F3A2E">ADMIN</text>
  </svg>
);

const Entete = ({ titre, retour }) => (
  <div className="entete">
    {retour && <button type="button" className="rond" aria-label="Retour" onClick={retour}><Ico d={I.back} /></button>}
    <h1 className="h titre">{titre}</h1>
  </div>
);
const Barre = ({ children }) => <div className="barre">{children}</div>;
const Erreur = ({ msg, onRetry }) => msg ? (
  <div className="erreur" role="alert"><span>{msg}</span>{onRetry && <button type="button" className="lien" onClick={onRetry}>Réessayer</button>}</div>
) : null;
const Vignette = ({ img, data }) => <span className="vignette" style={{ backgroundImage: `url("${data || (img ? ILLUS + img : ILLUS + '_defaut.webp')}")` }} />;
// « mer. 9 déc. » en fin de phrase : pas de second point.
const finPhrase = s => s.endsWith('.') ? s : s + '.';

/* ── Application ──────────────────────────────────────────────────────── */
export default function Admin() {
  const [code, setCode] = useState(lireCode());
  const [ecran, setEcran] = useState('accueil');
  const [etat, setEtat] = useState(null);
  const [erreurEtat, setErreurEtat] = useState('');
  const [b, setB] = useState(() => lireBrouillon());
  const [ed, setEd] = useState(() => lireBrouillon(CLE_EDITION));
  const [mode, setMode] = useState('nouveau'); // « nouveau » ou « edition »
  const [publiee, setPubliee] = useState(null);
  const [ouverture, setOuverture] = useState({ id: '', err: '' });
  const [aRelire, setARelire] = useState(0); // avis à relire (pastille de l'onglet Avis)
  const majAvis = () => api.avis('a-relire').then(r => setARelire(r.aRelire)).catch(() => {});
  // La réponse du cuisinier : calendrier et réserve lus dans src/repliques.js
  const [rq, setRq] = useState(null);
  const [rqErr, setRqErr] = useState('');
  const [rqDepart, setRqDepart] = useState({});
  const [rqMessage, setRqMessage] = useState('');
  const chargerRq = () => api.repliques().then(d => { setRq(d); setRqErr(''); }).catch(e => setRqErr(e.message));

  const charger = (c = code) => api.etat(c).then(e => { setEtat(e.recettes); setErreurEtat(''); return true; })
    .catch(e => { if (e.status === 401) { garderCode(''); setCode(''); } setErreurEtat(e.message); return false; });
  useEffect(() => { if (code || DEMO) { charger(); majAvis(); chargerRq(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const majNouveau = patch => setB(prev => { const n = { ...(prev || VIDE), ...patch }; garderBrouillon(n); return n; });
  const majEdition = patch => setEd(prev => { const n = { ...prev, ...patch }; garderBrouillon(n, CLE_EDITION); return n; });
  const maj = mode === 'edition' ? majEdition : majNouveau;
  const oublier = () => { garderBrouillon(null); setB(null); };
  const oublierEdition = () => { garderBrouillon(null, CLE_EDITION); setEd(null); };

  /** Ouvre une recette existante (en ligne ou programmée) pour la corriger. */
  const ouvrir = async (r, retour) => {
    if (ed?.recette?.id === r.id) { setMode('edition'); majEdition({ retour }); setEcran('apercu'); return; }
    if (ed?.modifie && !window.confirm(`Abandonner les corrections en cours de « ${ed.recette.name} » ?`)) return;
    setOuverture({ id: r.id, err: '' });
    try {
      const { recette } = await api.recette(r.id);
      const n = { ...VIDE, edition: true, recette, image: null, enLigne: estEnLigne(recette), dateOrig: recette.added || '', quand: 'garder', modifie: false, retour };
      garderBrouillon(n, CLE_EDITION); setEd(n); setMode('edition');
      setOuverture({ id: '', err: '' });
      setEcran('apercu');
    } catch (e) { setOuverture({ id: '', err: e.message }); }
  };
  const onCorrigee = res => {
    const r = ed.recette;
    setEtat(e => (e || []).map(x => x.id === res.id ? { ...x, name: r.name, cats: r.cats, added: res.added, img: res.img, ...(ed.image && { imgData: ed.image }) } : x));
    setPubliee({ id: res.id, name: r.name, added: res.added, corrigee: true });
    oublierEdition(); setMode('nouveau'); setEcran('fait');
  };
  useEffect(() => { window.scrollTo(0, 0); }, [ecran]);

  if (!code && !DEMO) return <Connexion onOk={c => { garderCode(c); setCode(c); setEcran('accueil'); }} />;

  const aller = setEcran;
  const props = { b: (mode === 'edition' ? ed : b) || VIDE, maj, aller, etat };
  const listes = { etat, ouvrir, ouverture };
  switch (ecran) {
    case 'saisie': return <Saisie {...props} />;
    case 'traitement': return <Traitement {...props} />;
    case 'apercu': return <Apercu {...props} onCorrigee={onCorrigee} />;
    case 'modifier': return <Modifier {...props} />;
    case 'publication': return <Publication {...props} onCorrigee={onCorrigee} onPubliee={(r) => { setPubliee(r); setEtat(e => [...(e || []), r]); oublier(); aller('fait'); }} />;
    case 'fait': return <Fait r={publiee} aller={aller} />;
    case 'replique': return (
      <FormReplique donnees={rq} depart={rqDepart} Entete={Entete} Erreur={Erreur} annuler={() => aller('repliques')} recharger={chargerRq}
        envoyer={async (body, jour) => {
          const res = await api.replique(body);
          setRq({ calendrier: res.calendrier, reserve: res.reserve });
          setRqMessage(jour ? `Programmée pour ${jour}.${res.remplacee ? ' L\'ancienne réplique de ce jour est dans la réserve.' : ''} Elle arrive dans Zéro Chichi d'ici quelques minutes.` : 'Mise de côté dans la réserve.');
          aller('repliques');
        }} />
    );
    default: return (
      <div className="ecran avec-onglets">
        {ecran === 'calendrier' ? <Calendrier {...listes} /> : ecran === 'recettes' ? <Recettes {...listes} />
          : ecran === 'avis' ? <Avis etat={etat} onCompte={setARelire} />
          : ecran === 'repliques' ? <ListeRepliques donnees={rq} erreur={rqErr} recharger={chargerRq} message={rqMessage} Entete={Entete} Erreur={Erreur}
              retour={() => { setRqMessage(''); aller('accueil'); }} ajouter={d => { setRqMessage(''); setRqDepart(d); aller('replique'); }} />
          : ecran === 'reglages' ? <Reglages onDeconnexion={() => { garderCode(''); setCode(''); }} />
          : <Accueil {...listes} aRelire={aRelire}
              cuisinier={<CarteRepliques donnees={rq} erreur={rqErr} Ico={Ico} chevron={I.chevron} ouvrir={() => aller('repliques')} />} erreur={erreurEtat} recharger={() => charger()} b={b} ed={ed} aller={aller} oublier={oublier} oublierEdition={oublierEdition}
              reprendre={() => { setMode('nouveau'); aller(b.image ? 'apercu' : 'traitement'); }}
              reprendreEdition={() => { setMode('edition'); aller('apercu'); }}
              nouveau={() => { setMode('nouveau'); oublier(); majNouveau({}); aller('saisie'); }} />}
        <Onglets ecran={ecran} aller={aller} aRelire={aRelire} />
      </div>
    );
  }
}

function Onglets({ ecran, aller, aRelire }) {
  const t = [['accueil', 'Accueil', I.home], ['calendrier', 'Calendrier', I.cal], ['recettes', 'Recettes', I.list], ['avis', 'Avis', I.chat], ['reglages', 'Réglages', I.gear]];
  return (
    <nav className="onglets">
      {t.map(([k, l, ic]) => (
        <button key={k} type="button" className={ecran === k || (k === 'accueil' && !t.some(x => x[0] === ecran)) ? 'on' : ''} aria-current={ecran === k ? 'page' : undefined} onClick={() => aller(k)}>
          <span className="ico-onglet"><Ico d={ic} size={24} sw={2} />{k === 'avis' && aRelire > 0 && <span className="pastille-nb" aria-label={`${aRelire} à relire`}>{aRelire}</span>}</span>{l}
        </button>
      ))}
    </nav>
  );
}

/* ── Connexion ────────────────────────────────────────────────────────── */
function Connexion({ onOk }) {
  const [c, setC] = useState('');
  const [err, setErr] = useState('');
  const [enCours, setEnCours] = useState(false);
  const valider = async e => {
    e.preventDefault();
    setEnCours(true); setErr('');
    try { await api.etat(c.trim()); onOk(c.trim()); } catch (x) { setErr(x.status === 401 ? 'Ce code ne fonctionne pas.' : x.message); }
    setEnCours(false);
  };
  return (
    <form className="ecran connexion" onSubmit={valider}>
      <Logo size={112} />
      <h1 className="h">Zéro Chichi Admin</h1>
      <p className="doux">Entre ton code d'accès. Il reste enregistré sur ce téléphone.</p>
      <label className="champ"><span>Code d'accès</span>
        <input type="password" autoComplete="current-password" value={c} onChange={e => setC(e.target.value)} autoFocus /></label>
      <Erreur msg={err} />
      <button className="bouton" type="submit" disabled={!c.trim() || enCours}>{enCours ? 'Vérification…' : 'Entrer'}</button>
    </form>
  );
}

/* ── Accueil ──────────────────────────────────────────────────────────── */
function Accueil({ cuisinier, aRelire, etat, erreur, recharger, b, ed, aller, nouveau, oublier, oublierEdition, reprendre, reprendreEdition, ouvrir, ouverture }) {
  const auj = today();
  const enLigne = etat?.filter(r => !r.added || r.added <= auj).length;
  const aVenir = useMemo(() => (etat || []).filter(r => r.added > auj).sort((x, y) => x.added.localeCompare(y.added)), [etat, auj]);
  return (
    <div className="pile">
      <div className="marque"><Logo size={48} /><div><div className="h t24">Zéro Chichi Admin</div><div className="doux">Bonjour Eric{DEMO && ' · démonstration'}</div></div></div>
      <button type="button" className="carte-action" onClick={nouveau}>
        <span className="pastille"><Ico d={I.plus} size={28} sw={2.6} color="#FBF6EA" /></span>
        <span><span className="h t22">Nouvelle recette</span><span className="sous">Une photo, du texte, ou les deux</span></span>
      </button>
      {b?.recette && (
        <div className="brouillon">
          <button type="button" className="ligne-btn" onClick={reprendre}>
            <span className="etiquette">Brouillon</span><span className="nom">{b.recette.name}</span><Ico d={I.chevron} size={18} />
          </button>
          <button type="button" className="rond petit" aria-label="Supprimer le brouillon" onClick={oublier}><Ico d={I.x} size={18} /></button>
        </div>
      )}
      {ed?.recette && ed.modifie && (
        <div className="brouillon">
          <button type="button" className="ligne-btn" onClick={reprendreEdition}>
            <span className="etiquette">Correction</span><span className="nom">{ed.recette.name}</span><Ico d={I.chevron} size={18} />
          </button>
          <button type="button" className="rond petit" aria-label="Abandonner la correction" onClick={oublierEdition}><Ico d={I.x} size={18} /></button>
        </div>
      )}
      {aRelire > 0 && (
        <div className="brouillon">
          <button type="button" className="ligne-btn" onClick={() => aller('avis')}>
            <span className="etiquette">Avis</span><span className="nom">{aRelire} à relire</span><Ico d={I.chevron} size={18} />
          </button>
        </div>
      )}
      {cuisinier}
      <Erreur msg={erreur} onRetry={recharger} />
      <Erreur msg={ouverture.err} />
      <div className="compteurs">
        <div><span className="h t28">{etat ? enLigne : '…'}</span><span className="doux">en ligne</span></div>
        <div><span className="h t28">{etat ? aVenir.length : '…'}</span><span className="doux">programmées</span></div>
      </div>
      <div className="titre-section"><h2 className="h t20">À venir</h2><span className="doux">lun · mer · ven</span></div>
      <div className="liste">
        {aVenir.slice(0, 4).map(r => <LigneRecette key={r.id} r={r} ouvrir={() => ouvrir(r, 'accueil')} charge={ouverture.id === r.id} />)}
        {etat && !aVenir.length && <p className="doux">Aucune recette programmée.</p>}
      </div>
      {aVenir.length > 4 && <button type="button" className="lien" onClick={() => aller('calendrier')}>Voir tout le calendrier</button>}
    </div>
  );
}

const LigneRecette = ({ r, ouvrir, charge }) => {
  const contenu = <><Vignette img={r.img} data={r.imgData} /><div className="txt"><span className="nom">{r.name}</span><span className="doux">{r.added ? jolieDate(r.added) : 'toujours'}</span></div></>;
  if (!ouvrir) return <div className="ligne">{contenu}</div>;
  return (
    <button type="button" className="ligne" onClick={ouvrir} disabled={charge} aria-label={`Ouvrir ${r.name} pour la corriger`}>
      {contenu}{charge ? <span className="tourne sombre" /> : <Ico d={I.chevron} size={18} color="#587062" />}
    </button>
  );
};

function Calendrier({ etat, ouvrir, ouverture }) {
  const auj = today();
  const aVenir = (etat || []).filter(r => r.added > auj).sort((x, y) => x.added.localeCompare(y.added));
  const parMois = [];
  for (const r of aVenir) {
    const k = r.added.slice(0, 7);
    if (parMois.at(-1)?.k !== k) parMois.push({ k, l: MOIS_LONG[+k.slice(5) - 1] + ' ' + k.slice(0, 4), r: [] });
    parMois.at(-1).r.push(r);
  }
  return (
    <div className="pile">
      <Entete titre="Calendrier" />
      <p className="doux">{finPhrase(`${aVenir.length} recettes programmées${aVenir.length ? `, jusqu'au ${jolieDate(aVenir.at(-1).added)}` : ''}`)} Touche une recette pour la corriger.</p>
      <Erreur msg={ouverture.err} />
      {parMois.map(m => (
        <section key={m.k} className="pile serre"><h2 className="h t20 mois">{m.l}</h2><div className="liste">{m.r.map(r => <LigneRecette key={r.id} r={r} ouvrir={() => ouvrir(r, 'calendrier')} charge={ouverture.id === r.id} />)}</div></section>
      ))}
      {!etat && <p className="doux">Chargement…</p>}
    </div>
  );
}

function Recettes({ etat, ouvrir, ouverture }) {
  const [q, setQ] = useState('');
  const [vue, setVue] = useState('enligne');
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const enLigne = (etat || []).filter(estEnLigne).sort((x, y) => (y.added || '').localeCompare(x.added || ''));
  const aVenir = (etat || []).filter(r => !estEnLigne(r)).sort((x, y) => x.added.localeCompare(y.added));
  const liste = (vue === 'enligne' ? enLigne : aVenir).filter(r => !q || norm(r.name).includes(norm(q)));
  return (
    <div className="pile">
      <Entete titre="Recettes" />
      <div className="segment" role="tablist">
        <button type="button" role="tab" aria-selected={vue === 'enligne'} className={vue === 'enligne' ? 'on' : ''} onClick={() => setVue('enligne')}>En ligne · {etat ? enLigne.length : '…'}</button>
        <button type="button" role="tab" aria-selected={vue === 'avenir'} className={vue === 'avenir' ? 'on' : ''} onClick={() => setVue('avenir')}>À venir · {etat ? aVenir.length : '…'}</button>
      </div>
      <label className="champ fixe"><span className="sr">Rechercher</span><input type="search" placeholder="Rechercher une recette" value={q} onChange={e => setQ(e.target.value)} /></label>
      <small className="doux">Touche une recette pour la relire et la corriger.</small>
      <Erreur msg={ouverture.err} />
      <div className="liste">{liste.map(r => <LigneRecette key={r.id} r={r} ouvrir={() => ouvrir(r, 'recettes')} charge={ouverture.id === r.id} />)}</div>
      {etat && !liste.length && <p className="doux">Aucune recette.</p>}
    </div>
  );
}

/* ── Avis (notes et commentaires des utilisateurs) ─────────────────────── */
const ACTIONS = {
  en_attente: [['publier', 'Publier'], ['refuser', 'Refuser']],
  masque: [['garder', 'Garder'], ['retirer', 'Retirer']],
  publie: [['garder', 'Garder'], ['retirer', 'Retirer']],
  refuse: [['publier', 'Publier']],
};
function Avis({ etat, onCompte }) {
  const [vue, setVue] = useState('a-relire');
  const [liste, setListe] = useState(null);
  const [err, setErr] = useState('');
  const [enCours, setEnCours] = useState(0);
  const noms = useMemo(() => Object.fromEntries((etat || []).map(r => [r.id, r.name])), [etat]);
  const charger = (v = vue) => {
    setErr('');
    api.avis(v).then(r => { setListe(r.avis); onCompte(r.aRelire); }).catch(e => setErr(e.message));
  };
  useEffect(() => { setListe(null); charger(vue); }, [vue]); // eslint-disable-line react-hooks/exhaustive-deps
  const decider = async (a, action) => {
    setEnCours(a.id); setErr('');
    try {
      await api.decision({ id: a.id, action });
      setListe(l => l.filter(x => x.id !== a.id));
      charger();
    } catch (e) { setErr(e.message); }
    setEnCours(0);
  };
  const actions = a => vue === 'publies' ? [['retirer', 'Retirer']] : ACTIONS[a.statut] || [];
  return (
    <div className="pile">
      <Entete titre="Avis" />
      <div className="segment" role="tablist">
        {[['a-relire', 'À relire'], ['publies', 'Publiés'], ['refuses', 'Refusés']].map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={vue === k} className={vue === k ? 'on' : ''} onClick={() => setVue(k)}>{l}</button>
        ))}
      </div>
      <Erreur msg={err} onRetry={() => charger()} />
      {!liste && !err && <p className="doux">Chargement…</p>}
      {liste && !liste.length && <p className="doux centre">{vue === 'a-relire' ? 'Tout est relu. Rien à modérer pour l’instant.' : vue === 'publies' ? 'Aucun commentaire publié.' : 'Aucun avis refusé.'}</p>}
      <div className="liste">
        {liste?.map(a => (
          <article key={a.id} className="carte avis">
            <div className="avis-tete"><span className="h t18">{noms[a.recette] || a.recette}</span><span className="doux">{jolieDate(a.date.slice(0, 10))}</span></div>
            <div className="doux"><span className="gras" style={{ color: 'var(--texte)' }}>{a.pseudo || 'Sans pseudo'}</span> · {a.note}/5{a.utile ? ` · utile ${a.utile}` : ''}</div>
            {a.alerte && <span className="alerte">{a.alerte}</span>}
            {a.texte && <p className="avis-texte">{a.texte}</p>}
            <div className="rang">
              {actions(a).map(([k, l]) => (
                <button key={k} type="button" className={'bouton petit' + (k === 'refuser' || k === 'retirer' ? ' danger' : '')} disabled={enCours === a.id} onClick={() => decider(a, k)}>{l}</button>
              ))}
            </div>
          </article>
        ))}
      </div>
      {vue === 'a-relire' && <small className="doux centre">Tous les autres avis sont publiés automatiquement. Un commentaire signalé reste visible ; au 3e signalement, il est masqué en attendant ta décision.</small>}
    </div>
  );
}

function Reglages({ onDeconnexion }) {
  return (
    <div className="pile">
      <Entete titre="Réglages" />
      <div className="carte pile serre">
        <span className="gras">Mise en forme</span><span className="doux">Claude (Anthropic), avec les règles de rédaction de Zéro Chichi.</span>
        <span className="gras">Illustrations</span><span className="doux">Gemini, style carnet aquarelle, sans texte.</span>
        <span className="gras">Publication</span><span className="doux">Directement sur le dépôt GitHub : Zéro Chichi est à jour en 1 à 2 minutes.</span>
      </div>
      <a className="bouton clair" href={SITE}>Ouvrir Zéro Chichi</a>
      {!DEMO && <button type="button" className="bouton clair" onClick={onDeconnexion}>Oublier le code sur ce téléphone</button>}
    </div>
  );
}

/* ── Saisie ───────────────────────────────────────────────────────────── */
function Saisie({ b, maj, aller }) {
  const appareil = useRef(), galerie = useRef();
  const [err, setErr] = useState('');
  const ajouter = async files => {
    setErr('');
    try {
      const nouvelles = await Promise.all([...files].slice(0, 6 - b.photos.length).map(reduirePhoto));
      maj({ photos: [...b.photos, ...nouvelles] });
    } catch { setErr('Cette photo n\'a pas pu être lue.'); }
  };
  const pret = b.texte.trim() || b.photos.length;
  return (
    <div className="ecran">
      <div className="pile defile">
        <Entete titre="Nouvelle recette" retour={() => aller('accueil')} />
        <div className="pile serre">
          <span className="gras">Photo</span>
          <div className="zone-photo">
            {b.photos.length ? (
              <div className="photos">
                {b.photos.map((p, i) => (
                  <div key={i} className="photo"><img src={p.url} alt={`Photo ${i + 1}`} />
                    <button type="button" className="rond petit" aria-label={`Retirer la photo ${i + 1}`} onClick={() => maj({ photos: b.photos.filter((_, j) => j !== i) })}><Ico d={I.x} size={16} /></button></div>
                ))}
              </div>
            ) : (<><Ico d={I.camera} size={36} sw={1.8} color="#587062" /><span className="doux centre">Une page de livre, une fiche, une capture d'écran…</span></>)}
            {b.photos.length < 6 && (
              <div className="rang">
                <button type="button" className="bouton petit" onClick={() => appareil.current.click()}><Ico d={I.camera} size={18} />Photographier</button>
                <button type="button" className="bouton petit clair" onClick={() => galerie.current.click()}><Ico d={I.image} size={18} />Galerie</button>
              </div>
            )}
            <input ref={appareil} type="file" accept="image/*" capture="environment" hidden onChange={e => { ajouter(e.target.files); e.target.value = ''; }} />
            <input ref={galerie} type="file" accept="image/*" multiple hidden onChange={e => { ajouter(e.target.files); e.target.value = ''; }} />
          </div>
          <Erreur msg={err} />
        </div>
        <label className="champ"><span>Texte de la recette</span>
          <textarea rows={8} value={b.texte} onChange={e => maj({ texte: e.target.value })} placeholder="Colle ou tape la recette telle quelle" />
          <small className="doux">Colle-la telle quelle : Claude s'occupe de la mise en forme.</small></label>
        <label className="champ"><span>Une précision pour Claude ? <span className="doux">(facultatif)</span></span>
          <input value={b.note} onChange={e => maj({ note: e.target.value })} placeholder="Ex. : version pour 6, garder le piment entier" /></label>
      </div>
      <Barre><button type="button" className="bouton" disabled={!pret} onClick={() => { maj({ recette: null, image: null, essaiIllus: 0 }); aller('traitement'); }}><Ico d={I.spark} size={20} />Mettre en forme</button></Barre>
    </div>
  );
}

/* ── Traitement : Claude puis illustration ────────────────────────────── */
async function fabriquerImage(recette, essai) {
  const brut = await api.illustrer({ prompt: promptIllustration(recette, essai) });
  const blob = b64EnBlob(brut.data, brut.type);
  const propre = brut.demo ? blob : await prepareIllustration(blob, true, true);
  const url = await blobToDataUrl(propre);
  if (!url.startsWith('data:image/webp')) throw new Error('Ce navigateur ne sait pas enregistrer l\'image au format WebP.');
  return url;
}

function Traitement({ b, maj, aller }) {
  const [etapes, setEtapes] = useState({ lecture: b.recette ? 'ok' : 'run', forme: b.recette ? 'ok' : 'run', illus: b.image ? 'ok' : 'wait', macros: b.image ? 'ok' : 'wait' });
  const [err, setErr] = useState('');
  const lance = useRef(false);
  const recetteRef = useRef(b.recette);
  const go = async () => {
    setErr('');
    let r = recetteRef.current;
    try {
      if (!r) {
        setEtapes(s => ({ ...s, lecture: 'run', forme: 'run' }));
        const res = await api.former({ texte: b.texte, note: b.note, photos: b.photos.map(({ type, data }) => ({ type, data })) });
        r = recetteRef.current = res.recette;
        maj({ recette: r, remarques: res.remarques || '' });
      }
      setEtapes(s => ({ ...s, lecture: 'ok', forme: 'ok', illus: 'run' }));
      const image = await fabriquerImage(r, b.essaiIllus || 0);
      maj({ image });
      setEtapes({ lecture: 'ok', forme: 'ok', illus: 'ok', macros: 'ok' });
    } catch (e) {
      setErr(e.message);
      setEtapes(s => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v === 'run' ? 'ko' : v])));
    }
  };
  useEffect(() => { if (!lance.current && !b.image) { lance.current = true; go(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const fini = etapes.illus === 'ok';
  const pct = Object.values(etapes).filter(v => v === 'ok').length * 25;
  const Etape = ({ s, t, d }) => (
    <div className="etape">
      <span className={'puce ' + s}>{s === 'ok' ? <Ico d={I.check} size={18} sw={3} color="#FBF6EA" /> : s === 'run' ? <span className="tourne" /> : s === 'ko' ? <Ico d={I.x} size={16} sw={3} color="#FBF6EA" /> : null}</span>
      <div><span className={'gras' + (s === 'wait' ? ' doux' : '')}>{t}</span><span className="doux petit-txt">{d}</span></div>
    </div>
  );
  return (
    <div className="ecran">
      <div className="pile defile">
        <Entete titre={fini ? 'C\'est prêt' : 'Un instant…'} retour={() => aller('saisie')} />
        <p>Claude rédige ta recette avec les mêmes règles que d'habitude, puis l'illustration est créée.</p>
        <div className="pile serre">
          <Etape s={etapes.lecture} t="Lecture de la photo et du texte" d="Ingrédients et étapes repérés" />
          <Etape s={etapes.forme} t="Mise en forme par Claude" d="Tutoiement, étapes courtes, astuce, catégorie" />
          <Etape s={etapes.illus} t="Illustration aquarelle" d="Gemini · sans texte, mise en scène adaptée au plat" />
          <Etape s={etapes.macros} t="Macros et saison" d={b.recette ? `Calcul pour ${b.recette.p} ${b.recette.yield ? b.recette.yield[1] : 'personnes'}` : 'Calcul par portion'} />
        </div>
        <div className="jauge" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div style={{ width: pct + '%' }} /></div>
        <Erreur msg={err} onRetry={go} />
        {!fini && !err && <small className="doux">Environ 30 secondes. Tu peux fermer l'app : la recette t'attendra en brouillon sur l'accueil.</small>}
      </div>
      <Barre><button type="button" className="bouton" disabled={!fini} onClick={() => aller('apercu')}>Voir l'aperçu</button></Barre>
    </div>
  );
}

/* ── Aperçu : la recette comme dans Zéro Chichi ───────────────────────── */
function Apercu({ b, maj, aller, etat, onCorrigee }) {
  const r = b.recette;
  const [illusEnCours, setIllusEnCours] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [err, setErr] = useState('');
  if (!r) return <div className="ecran"><div className="pile"><Entete titre="Aperçu" retour={() => aller('accueil')} /><p>Pas de recette en cours.</p></div></div>;
  const m = macros(r);
  const astuce = lireAstuce(r.tip);
  const saisons = seasonsOf(r);
  const autre = async () => {
    setIllusEnCours(true); setErr('');
    try { const essai = (b.essaiIllus || 0) + 1; maj({ image: await fabriquerImage(r, essai), essaiIllus: essai, modifie: true }); } catch (e) { setErr(e.message); }
    setIllusEnCours(false);
  };
  // Correction d'une recette déjà en ligne : mise à jour directe, la date ne change pas.
  const mettreAJour = async () => {
    setEnvoi(true); setErr('');
    try { onCorrigee(await api.corriger({ recette: r, image: b.image ? sansEntete(b.image) : undefined })); } catch (e) { setErr(e.message); setEnvoi(false); }
  };
  const image = b.image || (b.edition ? ILLUS + (r.img || '_defaut.webp') : null);
  return (
    <div className="ecran">
      <div className="defile apercu">
        <div className="illus" style={{ backgroundImage: image ? `url("${image}")` : undefined }}>
          <button type="button" className="rond flottant gauche" aria-label="Retour" onClick={() => aller(b.edition ? b.retour || 'recettes' : 'accueil')}><Ico d={I.back} /></button>
          <span className="badge">{b.edition ? (b.enLigne ? 'En ligne' : 'Programmée') : 'Aperçu'}</span>
          <button type="button" className="bouton petit clair flottant bas" disabled={illusEnCours} onClick={autre}>
            {illusEnCours ? <span className="tourne sombre" /> : <Ico d={I.redo} size={18} />}{illusEnCours ? 'Nouvelle image…' : 'Autre illustration'}</button>
        </div>
        <div className="pile corps">
          <Erreur msg={err} />
          {b.edition && (
            <div className="remarque">
              {b.enLigne ? 'Recette déjà en ligne. ' : finPhrase(`Programmée le ${jolieDate(b.dateOrig)}`) + ' '}
              {b.modifie ? 'Corrections pas encore envoyées.' : 'Touche « Modifier » pour la corriger.'}
            </div>
          )}
          {b.remarques && <div className="remarque"><span className="gras">Note de Claude : </span>{b.remarques}</div>}
          <h1 className="h t30">{r.name}</h1>
          <div className="tags">
            {r.cats.map(c => <span key={c} className="tag vert">{c}</span>)}
            <span className="tag orange">{fmtT(r.t)}{waitLabel(r) && ' + ' + waitLabel(r)}</span>
            <span className="tag">{r.p} {r.yield ? r.yield[r.p > 1 ? 1 : 0] : 'pers.'}</span>
            {saisons.map(s => <span key={s} className="tag">{SEASON_LABEL[s]}</span>)}
          </div>
          <div className="macros doux">{m.kcal} kcal · {m.p} g protéines · {m.g} g glucides · {m.l} g lipides, par {m.per}{!m.complete && ' (estimation partielle)'}</div>
          <h2 className="h t20">Ingrédients</h2>
          <div>{r.ing.map((i, k) => {
            const l = ingredientToLine(i), q = l.slice(0, l.length - String(i[2]).length).trim();
            return <div key={k} className="ing"><span className="gras q">{q}</span><span>{i[2]}</span></div>;
          })}</div>
          <h2 className="h t20">Étapes</h2>
          <ol className="etapes">{r.steps.map((s, k) => <li key={k}><span className="num h">{k + 1}</span><span>{s}</span></li>)}</ol>
          {r.tip && <div className="astuce"><span className="h">Astuce</span><span>{astuce.texte}</span>
            {astuce.liens.map(l => {
              const x = (etat || []).find(y => y.id === l.id);
              return <div key={l.id} className="ligne"><Vignette img={x?.img} data={x?.imgData} /><div className="txt"><span className="nom">{x?.name || l.texte}</span>
                {x && !estEnLigne(x) && <span className="doux">À venir : le lien apparaîtra le {jolieDate(x.added)}</span>}</div></div>;
            })}</div>}
        </div>
      </div>
      <Barre>
        <button type="button" className="bouton clair" onClick={() => aller('modifier')}><Ico d={I.pen} size={18} />Modifier</button>
        {!b.edition ? <button type="button" className="bouton" disabled={!b.image} onClick={() => aller('publication')}>Programmer</button>
          : b.enLigne ? <button type="button" className="bouton" disabled={!b.modifie || envoi || illusEnCours} onClick={mettreAJour}>
              {envoi ? 'Envoi…' : <><Ico d={I.upload} size={18} />Envoyer</>}</button>
          : <button type="button" className="bouton" disabled={illusEnCours} onClick={() => aller('publication')}>Valider</button>}
      </Barre>
    </div>
  );
}

/* ── Modifier ─────────────────────────────────────────────────────────── */
function Modifier({ b, maj, aller, etat }) {
  const r = b.recette;
  const [f, setF] = useState(() => ({
    name: r.name, cats: r.cats, t: r.t, p: r.p, astuce: lireAstuce(r.tip),
    ing: r.ing.map(ingredientToLine).join('\n'), steps: r.steps.join('\n'),
  }));
  const astuceAvant = useRef(f.astuce);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const enregistrer = () => {
    // Ligne non touchée : l'ingrédient d'origine est gardé tel quel (la relecture du texte peut l'arrondir).
    const avant = new Map(r.ing.map(i => [ingredientToLine(i).trim(), i]));
    const ing = f.ing.split('\n').map(l => l.trim()).filter(Boolean).map(l => avant.get(l) || parseIngredient(l)).filter(Boolean);
    const steps = f.steps.split('\n').map(l => l.trim()).filter(Boolean);
    const n = { ...r, name: f.name.trim() || r.name, cats: f.cats.length ? f.cats : r.cats, t: Math.max(1, +f.t || r.t), p: Math.max(1, +f.p || r.p), ing, steps };
    // Astuce non touchée : gardée telle quelle.
    const tip = f.astuce === astuceAvant.current ? r.tip : ecrireAstuce(f.astuce, id => (etat || []).find(x => x.id === id)?.name);
    if (tip) n.tip = tip; else delete n.tip;
    maj({ recette: n, modifie: true });
    aller('apercu');
  };
  return (
    <div className="ecran">
      <div className="pile defile">
        <Entete titre="Modifier" retour={() => aller('apercu')} />
        <label className="champ"><span>Titre</span><input value={f.name} onChange={set('name')} /></label>
        <fieldset className="champ"><legend>Catégories</legend>
          <div className="tags">{CATS.map(c => (
            <button key={c} type="button" aria-pressed={f.cats.includes(c)} className={'tag choix' + (f.cats.includes(c) ? ' vert' : '')}
              onClick={() => setF({ ...f, cats: f.cats.includes(c) ? f.cats.filter(x => x !== c) : [...f.cats, c] })}>{c}</button>
          ))}</div></fieldset>
        <div className="rang">
          <label className="champ"><span>Temps (min)</span><input type="number" inputMode="numeric" min="1" value={f.t} onChange={set('t')} /></label>
          <label className="champ"><span>Portions</span><input type="number" inputMode="numeric" min="1" value={f.p} onChange={set('p')} /></label>
        </div>
        <label className="champ"><span>Ingrédients <span className="doux">(un par ligne)</span></span><textarea rows={9} value={f.ing} onChange={set('ing')} /></label>
        <label className="champ"><span>Étapes <span className="doux">(une par ligne)</span></span><textarea rows={9} value={f.steps} onChange={set('steps')} /></label>
        <ChampAstuce valeur={f.astuce} changer={astuce => setF({ ...f, astuce })} recettes={etat} idRecette={r.id}
          Ico={Ico} I={I} Entete={Entete} Vignette={Vignette} jolieDate={jolieDate} estEnLigne={estEnLigne} />
      </div>
      <Barre><button type="button" className="bouton clair" onClick={() => aller('apercu')}>Annuler</button><button type="button" className="bouton" onClick={enregistrer}>Enregistrer</button></Barre>
    </div>
  );
}

/* ── Publication ──────────────────────────────────────────────────────── */
function Publication({ b, maj, aller, etat, onPubliee, onCorrigee }) {
  const r = b.recette;
  const creneau = useMemo(() => prochainCreneau(etat || []), [etat]);
  const saisons = seasonsOf(r);
  const [enCours, setEnCours] = useState(false);
  const [err, setErr] = useState('');
  const auj = today();
  const date = b.quand === 'maintenant' ? auj : b.quand === 'date' ? b.date : b.quand === 'garder' ? b.dateOrig : creneau;
  const memeJour = b.quand === 'date' && b.date ? (etat || []).filter(x => x.added === b.date && x.id !== r.id) : [];
  const Option = ({ v, titre, sous, children }) => (
    <div className={'option' + (b.quand === v ? ' on' : '')}>
      <button type="button" role="radio" aria-checked={b.quand === v} onClick={() => maj({ quand: v })}>
        <span className="radio" /><span><span className="gras">{titre}</span><span className="doux petit-txt">{sous}</span></span>
      </button>{b.quand === v && children}
    </div>
  );
  const publier = async () => {
    setEnCours(true); setErr('');
    try {
      if (b.edition) {
        onCorrigee(await api.corriger({ recette: { ...r, added: date }, image: b.image ? sansEntete(b.image) : undefined }));
        return;
      }
      const res = await api.publier({ recette: { ...r, added: date }, image: sansEntete(b.image) });
      onPubliee({ id: res.id, name: r.name, cats: r.cats, added: res.added, img: res.id + '.webp', imgData: b.image });
    } catch (e) { setErr(e.message); }
    setEnCours(false);
  };
  return (
    <div className="ecran">
      <div className="pile defile">
        <Entete titre="Quand la publier ?" retour={() => aller('apercu')} />
        <div className="ligne"><span className="vignette" style={{ backgroundImage: `url("${b.image || ILLUS + (r.img || '_defaut.webp')}")` }} />
          <div className="txt"><span className="h t18">{r.name}</span><span className="doux">{r.cats.join(', ')} · {b.edition ? 'corrections prêtes' : 'illustration ✓ · macros ✓'}</span></div></div>
        <div className="pile serre" role="radiogroup" aria-label="Date de publication">
          {b.edition
            ? <Option v="garder" titre="Garder la date prévue" sous={jolieDate(b.dateOrig)} />
            : <Option v="creneau" titre="Prochain créneau libre" sous={`${jolieDate(creneau)} · après les recettes déjà programmées`} />}
          <Option v="date" titre="Choisir une date" sous={saisons.length ? `Saison conseillée : ${saisons.map(s => SEASON_LABEL[s].toLowerCase()).join(' ou ')}` : 'Recette de toute saison'}>
            <label className="champ dedans"><span className="sr">Date</span><input type="date" min={auj} value={b.date} onChange={e => maj({ date: e.target.value })} /></label>
            {memeJour.length > 0 && <small className="doux dedans">Ce jour-là paraît déjà : {memeJour.map(x => x.name).join(', ')}. Les deux paraîtront ensemble.</small>}
          </Option>
          <Option v="maintenant" titre="Tout de suite" sous="Visible dans Zéro Chichi d'ici 1 à 2 minutes" />
        </div>
        <p className="doux">Le jour venu, la recette apparaît seule dans Zéro Chichi, avec la pastille « nouveau ». Rien d'autre à faire.</p>
        <Erreur msg={err} onRetry={publier} />
      </div>
      <Barre><button type="button" className="bouton" disabled={enCours || !date} onClick={publier}>{enCours ? 'Envoi…' : b.edition ? 'Enregistrer' : 'Publier'}</button></Barre>
    </div>
  );
}

function Fait({ r, aller }) {
  const auj = today();
  return (
    <div className="ecran">
      <div className="pile defile fait">
        <span className="puce ok grande"><Ico d={I.check} size={40} sw={3} color="#FBF6EA" /></span>
        <h1 className="h t30 centre">{r?.corrigee ? 'C\'est corrigé !' : 'C\'est envoyé !'}</h1>
        {r && <p className="centre"><strong>{r.name}</strong> {!r.added || r.added <= auj
          ? (r.corrigee ? 'sera à jour dans Zéro Chichi d\'ici 1 à 2 minutes.' : 'sera visible dans Zéro Chichi d\'ici 1 à 2 minutes.')
          : finPhrase(`paraîtra le ${jolieDate(r.added)}${r.corrigee ? ', avec tes corrections' : ''}`)}</p>}
      </div>
      <Barre><button type="button" className="bouton clair" onClick={() => aller('accueil')}>Accueil</button>
        {r?.corrigee ? <button type="button" className="bouton" onClick={() => aller('recettes')}>Recettes</button>
          : <button type="button" className="bouton" onClick={() => aller('saisie')}>Une autre</button>}</Barre>
    </div>
  );
}
