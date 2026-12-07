// Avis sur les recettes : pastille des listes, note sous le titre, section « Avis » de la fiche,
// feuille « Donner mon avis » et charte. Données : src/avis.js (service worker-avis/).
import { useState } from 'react';
import { Icon, Sheet } from './ui.jsx';
import { useAvisRecette, envoyerAvis, retirerAvis, basculerUtile, signalerAvis, avisChange, pseudoGarde, garderPseudo, fmtNote, NOTE_MIN_AFFICHEE } from './avis.js';

export const STAR = 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z';
const CHAT = 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z';
const THUMB = ['M7 10v11', 'M2 10h5v11H4a2 2 0 0 1-2-2z', 'M7 10l4-8a3 3 0 0 1 3 3v4h6a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.6 21H7'];
const SHIELD = 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z';
const MOTS_NOTE = ['', 'Bof', 'Moyen', 'Bien', 'Très bien', 'Un régal'];
const MAX_TEXTE = 300;

const Etoile = ({ on, size = 14 }) => (
  <Icon d={STAR} size={size} sw={1.6} fill={on ? 'var(--color-accent)' : 'var(--color-surface)'} stroke="#9A5F12" />
);

/** « il y a 3 jours » */
function ilYa(iso) {
  const j = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (!(j >= 0)) return '';
  if (j === 0) return 'aujourd’hui';
  if (j === 1) return 'hier';
  if (j < 30) return `il y a ${j} jours`;
  const m = Math.floor(j / 30);
  return m < 12 ? `il y a ${m} mois` : `il y a ${Math.floor(m / 12)} an${m >= 24 ? 's' : ''}`;
}

/* ── Pastille sur la vignette des listes (variante B validée) ── */
export function RatingPill({ x }) {
  if (!x) return null;
  return (
    <span aria-label={`Note ${fmtNote(x[0])} sur 5`} style={{ position: 'absolute', left: 4, bottom: 4, zIndex: 1, pointerEvents: 'none', display: 'inline-flex', alignItems: 'center', gap: 2, padding: '2px 6px', borderRadius: 999, background: 'var(--color-surface)', color: 'var(--color-text)', fontSize: 11, fontWeight: 700, boxShadow: 'var(--shadow-md)' }}>
      <Etoile on size={11} />{fmtNote(x[0])}
    </span>
  );
}

/* ── Note sous le titre de la fiche ── */
export function RatingTag({ x, onClick }) {
  return (
    <button className="reset tag tag-accent hit" onClick={onClick} style={{ gap: 4, cursor: 'pointer', fontWeight: 700 }}
      aria-label={x ? `Note ${fmtNote(x[0])} sur 5, ${x[1]} notes. Voir les avis` : 'Donner ta note'}>
      <Etoile on size={13} />{x ? `${fmtNote(x[0])} · ${x[1]} notes` : 'Donne ta note'}
    </button>
  );
}

/* ── Étoiles à toucher ── */
function ChoixNote({ value, onPick, size = 34 }) {
  return (
    <div role="radiogroup" aria-label="Ta note" style={{ display: 'flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} sur 5 : ${MOTS_NOTE[n]}`} className="reset press"
          onClick={() => onPick(n)} style={{ width: size + 10, height: size + 10, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <Etoile on={n <= value} size={size} />
        </button>
      ))}
    </div>
  );
}

/* ── Section « Avis » en bas de la fiche recette ── */
export function AvisSection({ r, px, wide, flash, onWrite, onCharte }) {
  const { data, charge, erreur, recharger, modifier } = useAvisRecette(r.id);
  const [tous, setTous] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const moi = data?.moi;

  const noter = async n => {
    if (envoi) return;
    setEnvoi(true);
    modifier(d => ({ ...d, moi: { ...(d.moi || { pseudo: '', texte: '', statut: 'publie' }), note: n } }));
    try {
      await envoyerAvis({ recette: r.id, note: n, pseudo: moi?.pseudo || '', texte: moi?.texte || '' });
      flash(moi ? 'Note mise à jour' : 'Merci pour ta note !');
      avisChange();
    } catch (e) { flash(e.message, 2600); recharger(); }
    setEnvoi(false);
  };
  const utile = async c => {
    const deja = data.votes?.u?.includes(c.id);
    modifier(d => ({ ...d, votes: { ...d.votes, u: deja ? d.votes.u.filter(x => x !== c.id) : [...(d.votes?.u || []), c.id] },
      commentaires: d.commentaires.map(x => (x.id === c.id ? { ...x, utile: Math.max(0, x.utile + (deja ? -1 : 1)) } : x)) }));
    try { await basculerUtile(c.id); } catch (e) { flash(e.message, 2600); recharger(); }
  };
  const signaler = async c => {
    if (!window.confirm('Signaler ce commentaire ? Il sera relu, et masqué s’il est signalé plusieurs fois.')) return;
    modifier(d => ({ ...d, votes: { ...d.votes, s: [...(d.votes?.s || []), c.id] } }));
    try { await signalerAvis(c.id); flash('Merci, c’est signalé'); } catch (e) { flash(e.message, 2600); recharger(); }
  };

  const n = data?.n || 0;
  const coms = data?.commentaires || [];
  const visibles = tous ? coms : coms.slice(0, 3);
  const carte = { padding: 16, borderRadius: 22, background: 'var(--color-surface)' };

  return (
    <section id="avis" aria-labelledby="avis-titre" style={{ padding: `28px ${px}px 0`, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
        <h2 id="avis-titre" className="h" style={{ fontSize: wide ? 24 : 20, margin: 0 }}>Avis</h2>
        {data && <span className="muted" style={{ fontSize: 13 }}>{n} note{n > 1 ? 's' : ''} · {coms.length} commentaire{coms.length > 1 ? 's' : ''}</span>}
      </div>

      {!data && (
        <div className="muted" style={{ ...carte, fontSize: 14 }}>
          {charge && erreur ? <>Avis indisponibles pour l’instant. <button className="reset" onClick={recharger} style={{ textDecoration: 'underline', fontWeight: 700, cursor: 'pointer' }}>Réessayer</button></> : 'Chargement des avis…'}
        </div>
      )}

      {data && n >= NOTE_MIN_AFFICHEE && (
        <div style={{ ...carte, display: 'flex', gap: 18, alignItems: 'center' }}>
          <div style={{ width: 88, flex: 'none', textAlign: 'center' }}>
            <div className="h" style={{ fontSize: 40, lineHeight: 1 }}>{fmtNote(data.moyenne)}</div>
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>sur 5</div>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }} aria-label="Répartition des notes">
            {[5, 4, 3, 2, 1].map(k => (
              <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 10, textAlign: 'right', fontWeight: 700 }}>{k}</span>
                <div style={{ flex: 1, height: 8, borderRadius: 99, background: 'var(--color-neutral-100)', overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 99, background: 'var(--color-accent)', width: `${Math.round((data.repartition[k - 1] / n) * 100)}%` }} />
                </div>
                <span className="muted" style={{ width: 18 }}>{data.repartition[k - 1]}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {data && n > 0 && n < NOTE_MIN_AFFICHEE && (
        <div className="muted" style={{ fontSize: 13.5 }}>Encore {NOTE_MIN_AFFICHEE - n} note{NOTE_MIN_AFFICHEE - n > 1 ? 's' : ''} et la moyenne s’affichera.</div>
      )}

      <div style={{ padding: 16, borderRadius: 22, background: 'var(--color-accent-100)', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="h" style={{ fontSize: 17 }}>{moi ? 'Ta note' : 'Tu l’as cuisinée ?'}</div>
        <ChoixNote value={moi?.note || 0} onPick={noter} />
        <div style={{ fontSize: 14, minHeight: 19 }} aria-live="polite">
          {moi ? `${MOTS_NOTE[moi.note]} (${moi.note}/5). Touche une étoile pour changer.` : 'Touche une étoile pour noter, même sans commentaire.'}
        </div>
        {moi?.texte && moi.statut === 'en_attente' && <div style={{ fontSize: 13.5 }}>Ton commentaire est en cours de relecture.</div>}
        {moi?.texte && moi.statut === 'refuse' && <div style={{ fontSize: 13.5 }}>Ton commentaire n’a pas été publié. Tu peux le modifier.</div>}
        {moi?.texte && moi.statut === 'masque' && <div style={{ fontSize: 13.5 }}>Ton commentaire a été signalé ; il est masqué en attendant sa relecture.</div>}
        <button className="btn btn-primary" onClick={() => onWrite(moi)} style={{ alignSelf: 'flex-start', height: 44, padding: '0 18px', gap: 8, marginTop: 4 }}>
          <Icon d={CHAT} size={18} sw={2.2} />{moi?.texte ? 'Modifier mon commentaire' : 'Ajouter un commentaire'}
        </button>
      </div>

      {visibles.map(c => {
        const mien = moi && c.id === moi.id;
        const aUtile = data.votes?.u?.includes(c.id);
        const aSignale = data.votes?.s?.includes(c.id);
        return (
          <article key={c.id} style={{ ...carte, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span aria-hidden="true" style={{ width: 34, height: 34, flex: 'none', borderRadius: '50%', background: 'var(--color-accent-2-100)', color: 'var(--color-accent-2-800)', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 14 }}>{(c.pseudo[0] || '?').toUpperCase()}</span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, overflowWrap: 'anywhere' }}>{c.pseudo}{mien && <span className="muted" style={{ fontWeight: 400 }}> (toi)</span>}</div>
                <div className="muted" style={{ fontSize: 12 }}>{c.note}/5 · {ilYa(c.date)}</div>
              </div>
            </div>
            <div style={{ fontSize: 15, lineHeight: 1.45, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{c.texte}</div>
            {!mien && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button className="reset hit" onClick={() => utile(c)} aria-pressed={!!aUtile}
                  style={{ minHeight: 36, display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: aUtile ? 700 : 400, color: 'var(--color-accent-2-600)', cursor: 'pointer' }}>
                  <Icon d={THUMB} size={15} sw={2} fill={aUtile ? 'var(--color-accent-2-100)' : 'none'} />Utile{c.utile ? ` (${c.utile})` : ''}
                </button>
                {aSignale
                  ? <span className="muted" style={{ fontSize: 13 }}>Signalé</span>
                  : <button className="reset hit muted" onClick={() => signaler(c)} style={{ minHeight: 36, fontSize: 13, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>Signaler</button>}
              </div>
            )}
          </article>
        );
      })}
      {coms.length > 3 && !tous && (
        <button className="btn btn-secondary" onClick={() => setTous(true)} style={{ height: 44 }}>Voir les {coms.length} commentaires</button>
      )}
      <div className="muted" style={{ fontSize: 12.5, textAlign: 'center', lineHeight: 1.4 }}>
        Un commentaire gênant ? Touche « Signaler ». <button className="reset" onClick={onCharte} style={{ textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', color: 'inherit', font: 'inherit' }}>Charte des avis</button>
      </div>
    </section>
  );
}

/* ── Feuille « Donner mon avis » ── */
export function AvisSheet({ r, moi, onClose, flash, onCharte }) {
  const [note, setNote] = useState(moi?.note || 0);
  const [pseudo, setPseudo] = useState(moi?.pseudo || pseudoGarde());
  const [texte, setTexte] = useState(moi?.texte || '');
  const [err, setErr] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [fini, setFini] = useState(null); // statut renvoyé

  const envoyer = async () => {
    setErr('');
    if (!note) { setErr('Choisis d’abord une note (les étoiles).'); return; }
    if (texte.trim() && pseudo.trim().length < 2) { setErr('Indique ton prénom ou un pseudo.'); return; }
    setEnvoi(true);
    try {
      const res = await envoyerAvis({ recette: r.id, note, pseudo: pseudo.trim(), texte: texte.trim() });
      if (pseudo.trim()) garderPseudo(pseudo.trim());
      avisChange();
      setFini(res.statut);
    } catch (e) { setErr(e.message); }
    setEnvoi(false);
  };
  const retirer = async () => {
    if (!window.confirm('Retirer ta note et ton commentaire sur cette recette ?')) return;
    setEnvoi(true);
    try { await retirerAvis(r.id); avisChange(); flash('Ton avis est retiré'); onClose(); } catch (e) { setErr(e.message); setEnvoi(false); }
  };

  if (fini) return (
    <Sheet title="Merci !" onClose={onClose}>
      <div style={{ fontSize: 15.5, lineHeight: 1.5 }}>
        {fini === 'en_attente'
          ? 'Ta note compte déjà. Ton commentaire contient un lien, une adresse, un numéro ou un mot à vérifier : il apparaîtra après une petite relecture.'
          : texte.trim() ? 'Ta note et ton commentaire sont en ligne. Merci de partager ton expérience !' : 'Ta note est en ligne. Merci !'}
      </div>
      <button className="btn btn-primary" onClick={onClose} style={{ height: 50, fontSize: 16 }}>Retour à la recette</button>
    </Sheet>
  );

  return (
    <Sheet title="Ton avis" onClose={onClose}>
      <div className="muted" style={{ fontSize: 14, marginTop: -10 }}>{r.name}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>Ta note</div>
        <ChoixNote value={note} onPick={setNote} size={36} />
      </div>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontWeight: 700, fontSize: 14 }}>Ton prénom ou pseudo</span>
        <input className="input" value={pseudo} onChange={e => setPseudo(e.target.value.slice(0, 30))} autoComplete="nickname" maxLength={30} style={{ height: 46 }} />
        <span className="muted" style={{ fontSize: 12 }}>Gardé sur ce téléphone pour la prochaine fois.</span>
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontWeight: 700, fontSize: 14 }}>Ton commentaire <span className="muted" style={{ fontWeight: 400 }}>(facultatif)</span></span>
        <textarea className="input" value={texte} onChange={e => setTexte(e.target.value.slice(0, MAX_TEXTE))} rows={4} maxLength={MAX_TEXTE}
          placeholder="Une astuce, une variante, ton ressenti…" style={{ resize: 'none', padding: '12px 14px', lineHeight: 1.4, borderRadius: 18 }} />
        <span className="muted" style={{ fontSize: 12, alignSelf: 'flex-end' }}>{texte.length} / {MAX_TEXTE}</span>
      </label>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 16, background: 'var(--color-neutral-100)', fontSize: 13, lineHeight: 1.45 }}>
        <Icon d={SHIELD} size={20} sw={2} style={{ flex: 'none', marginTop: 1 }} />
        <span>Ton commentaire est publié tout de suite. S’il contient un lien, une adresse, un numéro de téléphone ou des grossièretés, il sera relu avant d’apparaître. <button className="reset" onClick={onCharte} style={{ textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', font: 'inherit', color: 'inherit' }}>Charte des avis</button></span>
      </div>
      {err && <div role="alert" style={{ color: 'var(--color-error)', fontSize: 14, fontWeight: 600 }}>{err}</div>}
      <button className="btn btn-primary" onClick={envoyer} disabled={envoi} style={{ height: 50, fontSize: 16 }}>{envoi ? 'Envoi…' : 'Envoyer mon avis'}</button>
      {moi && <button className="btn btn-ghost" onClick={retirer} disabled={envoi} style={{ alignSelf: 'center', fontSize: 14, textDecoration: 'underline', textUnderlineOffset: 3 }}>Retirer mon avis</button>}
    </Sheet>
  );
}

/* ── Charte des avis ── */
export function CharteSheet({ onClose }) {
  const p = { margin: 0, fontSize: 15, lineHeight: 1.5 };
  return (
    <Sheet title="Charte des avis" onClose={onClose}>
      <p style={p}>Les avis servent à aider les autres à cuisiner : ce que tu as aimé, ce que tu as changé, une astuce.</p>
      <p style={p}><strong>Pas de compte, pas d’adresse mail.</strong> Seuls ta note, ton pseudo et ton commentaire sont publiés. Un identifiant au hasard, gardé sur ce téléphone, permet de modifier ou retirer ton avis.</p>
      <p style={p}><strong>Publiés tout de suite</strong>, sauf s’ils contiennent un lien, une adresse, un numéro de téléphone, des grossièretés, des propos haineux, des menaces ou de la publicité : ils sont alors relus avant d’apparaître.</p>
      <p style={p}><strong>Un commentaire te gêne ?</strong> Touche « Signaler ». Il est relu, et masqué tout de suite s’il est signalé par plusieurs personnes.</p>
      <p style={p}>Zéro Chichi peut retirer à tout moment un commentaire qui ne respecte pas cette charte.</p>
      <button className="btn btn-primary" onClick={onClose} style={{ height: 50, fontSize: 16 }}>J’ai compris</button>
    </Sheet>
  );
}
