// Petit accessoire de saison posé à côté du mot « Zéro » du logo.
// Les positions sont en pixels de logo-zero-chichi.png (560 × 252), converties en % de l'image.
import { BASE } from './lib.js';

// [id, mois, jour] de début ; la dernière période commencée l'emporte.
// Fêtes : bonnet du 15 au 20 déc., Père Noël du 21 au 27 déc., danseurs du 28 déc. au 3 janv. (d'où la valeur de départ).
const PERIODS = [
  ['hiver', 1, 4], ['printemps', 3, 20], ['ete1', 6, 21], ['ete2', 8, 6],
  ['automne1', 9, 23], ['automne2', 11, 7], ['noel', 12, 15], ['pere-noel', 12, 21], ['nouvel-an', 12, 28],
];

function seasonalAccessory(date = new Date()) {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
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

// Rênes du Père Noël : des mains jusqu'au « Z », sous « Zéro » (coordonnées du logo).
const RENES = ['M415.8 70.6 Q370 126 318 104', 'M415.8 72.6 Q375 130 322 108'];

// Les accessoires plus hauts ou plus larges que le logo restent sous le haut du rond orange ;
// ceux qui dépassent à droite élargissent la place réservée au logo.
const RIGHT = { 'nouvel-an': 738, 'pere-noel': 586 };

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
