// Petit accessoire de saison posé à côté du mot « Zéro » du logo.
// Les positions sont en pixels de logo-zero-chichi.png (560 × 252), converties en % de l'image.
import { BASE } from './lib.js';

// [id, mois, jour] de début ; la dernière période commencée l'emporte.
// Fêtes : bonnet du 15 au 20 déc., Père Noël du 21 au 27 déc., danseurs du 28 déc. au 3 janv. (d'où la valeur de départ).
const PERIODS = [
  ['hiver', 1, 4], ['printemps', 3, 20], ['ete1', 6, 21], ['ete2', 8, 6],
  ['automne1', 9, 23], ['automne2', 11, 7], ['noel', 12, 15], ['pere-noel', 12, 21], ['nouvel-an', 12, 28],
];

// Dimanche de Pâques (calendrier grégorien, algorithme de Meeus).
function paques(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mois - 1, jour);
}
const jour = (y, m, d) => new Date(y, m - 1, d);
const plus = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
// n-ième jour de la semaine (0 = dimanche) d'un mois ; n = -1 : le dernier.
function nieme(y, m, wd, n) {
  if (n < 0) { const fin = jour(y, m + 1, 0); return plus(fin, -((fin.getDay() - wd + 7) % 7)); }
  const debut = jour(y, m, 1); return plus(debut, (wd - debut.getDay() + 7) % 7 + 7 * (n - 1));
}
// Fête des mères : dernier dimanche de mai, ou 1er dimanche de juin si c'est la Pentecôte.
function feteDesMeres(y) {
  const d = nieme(y, 5, 0, -1);
  return +d === +plus(paques(y), 49) ? plus(d, 7) : d;
}

// Animations de l'année : [id, (année) => jour de la fête]. Chacune s'affiche 3 jours avant et 3 jours après,
// et passe avant la saison. Si deux se chevauchent, celle dont la fête est la plus proche l'emporte.
const EVENTS = [
  ['epiphanie', y => jour(y, 1, 6)],
  ['chandeleur', y => jour(y, 2, 2)],
  ['saint-valentin', y => jour(y, 2, 14)],
  ['mardi-gras', y => plus(paques(y), -47)],
  ['poisson-avril', y => jour(y, 4, 1)],
  ['paques', y => paques(y)],
  ['muguet', y => jour(y, 5, 1)],
  ['fete-des-meres', y => feteDesMeres(y)],
  ['fete-des-peres', y => nieme(y, 6, 0, 3)],
  ['fete-musique', y => jour(y, 6, 21)],
  ['14-juillet', y => jour(y, 7, 14)],
  ['vacances', y => jour(y, 8, 1)],          // grands départs
  ['rentree', y => jour(y, 9, 1)],
  ['halloween', y => jour(y, 10, 31)],
  ['beaujolais', y => nieme(y, 11, 4, 3)],   // 3e jeudi de novembre
  ['saint-nicolas', y => jour(y, 12, 6)],
];
const AUTOUR = 3, JOUR = 86400000;

function seasonalAccessory(date = new Date()) {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  // Les fêtes de fin d'année (danseurs jusqu'au 3 janvier) gardent leurs dates.
  if (md > 103 && md < 1215) {
    const auj = jour(date.getFullYear(), date.getMonth() + 1, date.getDate());
    let best = null, ecart = Infinity;
    for (const [id, fete] of EVENTS) {
      const e = Math.abs(Math.round((auj - fete(auj.getFullYear())) / JOUR));
      if (e <= AUTOUR && e < ecart) { best = id; ecart = e; }
    }
    if (best) return best;
  }
  let id = 'nouvel-an';
  for (const [p, m, j] of PERIODS) if (md >= m * 100 + j) id = p;
  return id;
}

const W = 560, H = 252, pc = v => `${v}%`;
// Posé sur la ligne : bord gauche x, largeur w, bas de l'image à la hauteur yb.
const onLine = (f, x, w, yb, rot) => ({ f, style: { left: pc(x / W * 100), width: pc(w / W * 100), bottom: pc((H - yb) / H * 100), transform: rot ? `rotate(${rot}deg)` : undefined } });
// Accroché par le haut (y), hauteur h facultative.
const fromTop = (f, x, w, y, h, rot) => ({ f, style: { left: pc(x / W * 100), width: pc(w / W * 100), top: pc(y / H * 100), height: h ? pc(h / H * 100) : 'auto', transform: rot ? `rotate(${rot}deg)` : undefined } });

const LAYOUT = {
  automne1: [onLine('automne1', 472, 88, 115, -12)],          // feuille morte
  automne2: [onLine('automne2', 473, 94, 129)],               // champignons
  hiver: [fromTop('hiver_cap', 277, 198, 22, 46), onLine('hiver_sol', 473, 88, 128)],
  printemps: [onLine('printemps', 475, 68, 131)],             // pâquerettes
  ete1: [onLine('ete1', 472, 96, 131)],                       // parasol
  ete2: [onLine('ete2', 478, 68, 124)],                       // ballon
  noel: [fromTop('noel', 417, 82, 22, 0, 14)],                // bonnet posé sur le « o »
  'pere-noel': [fromTop('pere-noel', 414, 172, 6)],           // assis sur le « hi », rênes vers le « Z »
  'nouvel-an': [onLine('nouvel-an', 552, 186, 198)],          // danseurs et feu d'artifice après le « i »
};

// Animations de l'année : posées sur la ligne de « Chichi », juste après le « i », [largeur].
// Elles ne dépassent pas le haut du rond orange (hauteur 192 au plus).
const A_COTE = {
  epiphanie: 180, chandeleur: 164, 'saint-valentin': 159, 'mardi-gras': 180, 'poisson-avril': 180,
  paques: 157, muguet: 132, 'fete-des-meres': 117, 'fete-des-peres': 153, 'fete-musique': 180,
  '14-juillet': 112, vacances: 120, rentree: 180, halloween: 174, beaujolais: 180, 'saint-nicolas': 180,
};
for (const [id, w] of Object.entries(A_COTE)) LAYOUT[id] = [onLine(id, 554, w, 198)];

// Rênes du Père Noël : des mains jusqu'au « Z », sous « Zéro » (coordonnées du logo).
const RENES = ['M415.8 70.6 Q370 126 318 104', 'M415.8 72.6 Q375 130 322 108'];

// Les accessoires plus hauts ou plus larges que le logo restent sous le haut du rond orange ;
// ceux qui dépassent à droite élargissent la place réservée au logo.
const RIGHT = { 'nouvel-an': 738, 'pere-noel': 586 };
for (const [id, w] of Object.entries(A_COTE)) RIGHT[id] = 554 + w;

export function SeasonalLogo({ height = 64, date }) {
  const id = seasonalAccessory(date);
  const parts = LAYOUT[id] || [];
  const extra = RIGHT[id] ? (RIGHT[id] - W) / H * height : 0;
  return (
    <div style={{ position: 'relative', flex: 'none', height, marginRight: extra }}>
      <img src={`${BASE}assets/logo-zero-chichi.png`} alt="Zéro Chichi" style={{ height, width: 'auto', display: 'block' }} />
      {id === 'pere-noel' && (
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
          {RENES.map(d => <path key={d} d={d} fill="none" stroke="#6E4828" strokeWidth="2.2" strokeLinecap="round" />)}
        </svg>
      )}
      {parts.map(a => (
        <img key={a.f} src={`${BASE}assets/saisons/${a.f}.webp`} alt="" aria-hidden="true"
          style={{ position: 'absolute', pointerEvents: 'none', height: 'auto', ...a.style }} />
      ))}
    </div>
  );
}
