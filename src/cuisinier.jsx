// Rubrique « La réponse du cuisinier » en haut de l'accueil : une réplique par jour, la même pour tout le monde.
// La question s'affiche, la réponse se découvre d'un geste ; elle reste découverte jusqu'au lendemain.
import { useState } from 'react';
import { REPLIQUES } from './repliques.js';
import { Icon } from './ui.jsx';
import { shareLink, APP_URL } from './share.jsx';
import { track } from './stats.js';

const KEY = 'zc-cuisinier-vu';
const SHARE = ['M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8', 'M16 6l-4-4-4 4M12 2v13'];
const TOQUE = ['M6 13.9A4 4 0 0 1 7.2 6a5 5 0 0 1 9.6 0A4 4 0 0 1 18 13.9V20H6z', 'M6 17h12'];

// Jour de l'année en heure locale : 1 le 1er janvier.
function dayOfYear(d) {
  return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 1)) / 864e5) + 1;
}
const dayKey = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export function repliqueDuJour(date = new Date()) {
  const n = (dayOfYear(date) - 1) % REPLIQUES.length;
  const [q, r] = REPLIQUES[n];
  return { n: n + 1, q, r };
}

export function CuisinierCard({ flash }) {
  const now = new Date();
  const { q, r } = repliqueDuJour(now);
  const today = dayKey(now);
  const [open, setOpen] = useState(() => { try { return localStorage.getItem(KEY) === today; } catch { return false; } });
  const date = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  const reveal = () => {
    setOpen(true);
    try { localStorage.setItem(KEY, today); } catch { /* stockage indisponible */ }
    track('cuisinier-revele', 'Réponse du cuisinier découverte');
  };
  const share = async () => {
    const res = await shareLink({ title: 'La réponse du cuisinier', text: `— ${q}\n— ${r}\n\nLa réponse du cuisinier, chaque jour dans Zéro Chichi :`, url: APP_URL });
    if (res === 'copied') flash('Lien copié');
    if (res === 'shared' || res === 'copied') track('cuisinier-partage', 'Réponse du cuisinier partagée');
  };

  return (
    <section className="screen" aria-label="La réponse du cuisinier"
      style={{ borderRadius: 28, background: 'var(--color-accent-2-700)', color: 'var(--color-bg)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12, boxShadow: 'var(--shadow-md)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 40, height: 40, flex: 'none', borderRadius: '50%', background: 'var(--color-accent)', color: 'var(--color-accent-2-800)', display: 'grid', placeItems: 'center' }}>
          <Icon d={TOQUE} size={22} sw={2.2} />
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <h2 className="h" style={{ margin: 0, fontSize: 19, lineHeight: 1.15 }}>La réponse du cuisinier</h2>
          <span style={{ fontSize: 12, color: 'var(--color-accent-2-100)' }}>
            {date.charAt(0).toUpperCase() + date.slice(1)} · une par jour
          </span>
        </div>
      </div>

      <p style={{ margin: 0, fontSize: 17, fontWeight: 600, lineHeight: 1.35 }}>— {q}</p>

      {!open ? (
        <button className="reset press" onClick={reveal}
          style={{ alignSelf: 'flex-start', height: 44, padding: '0 20px', borderRadius: 999, background: 'var(--color-accent)', color: 'var(--color-accent-2-800)', fontFamily: 'var(--font-heading)', fontSize: 15 }}>
          Voir la réponse
        </button>
      ) : (
        <div className="screen" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} aria-live="polite">
          <p className="h" style={{ margin: 0, padding: '12px 14px', borderRadius: 20, background: 'var(--color-accent-100)', color: 'var(--color-text)', fontSize: 18, lineHeight: 1.3 }}>— {r}</p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <button className="reset press" onClick={share}
              style={{ display: 'flex', alignItems: 'center', gap: 6, height: 44, padding: '0 16px', borderRadius: 999, border: '1.5px solid var(--color-accent-2-100)', color: 'var(--color-bg)', fontSize: 13.5, fontWeight: 700 }}>
              <Icon d={SHARE} size={16} sw={2.5} />Partager
            </button>
            <span style={{ fontSize: 12.5, color: 'var(--color-accent-2-100)' }}>La suivante, demain.</span>
          </div>
        </div>
      )}
    </section>
  );
}
