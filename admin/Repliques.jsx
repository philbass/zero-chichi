// « La réponse du cuisinier » dans l'admin : carte de l'accueil, liste des répliques (programmées, réserve)
// et ajout d'une réplique. Les données viennent de src/repliques.js sur GitHub (GET /repliques du relais).
import { useMemo, useState } from 'react';

const TOQUE = ['M6 13.9A4 4 0 0 1 7.2 6a5 5 0 0 1 9.6 0A4 4 0 0 1 18 13.9V20H6z', 'M6 17h12'];
const pad = n => String(n).padStart(2, '0');
const cleDe = d => `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const decaler = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
// Date affichée pour une clé MM-JJ : la prochaine occurrence à partir d'aujourd'hui.
function prochaine(cle, depuis = new Date()) {
  const [m, j] = cle.split('-').map(Number);
  const d = new Date(depuis.getFullYear(), m - 1, j);
  if (d < new Date(depuis.getFullYear(), depuis.getMonth(), depuis.getDate())) d.setFullYear(d.getFullYear() + 1);
  return d;
}
const jourLong = d => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const sansAccents = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function CarteRepliques({ donnees, erreur, ouvrir, chevron, ...c }) {
  const { Ico } = c;
  const auj = new Date();
  const p = donnees?.calendrier[cleDe(auj)];
  return (
    <section className="carte-cuisinier" aria-label="La réponse du cuisinier">
      <div className="cc-tete">
        <span className="cc-rond"><Ico d={TOQUE} size={20} sw={2.2} /></span>
        <div><h2 className="h t18">La réponse du cuisinier</h2><span className="cc-doux">Aujourd'hui, {jourLong(auj)}</span></div>
      </div>
      {p ? <p className="cc-texte"><b>— {p[0]}</b><br />— {p[1]}</p>
        : <p className="cc-texte cc-doux">{erreur || 'Chargement…'}</p>}
      <div className="cc-pied">
        <span className="cc-doux">{donnees ? `${Object.keys(donnees.calendrier).length} programmées · ${donnees.reserve.length} en réserve` : ''}</span>
        <button type="button" className="cc-lien" onClick={ouvrir}>Voir et ajouter<Ico d={chevron} size={18} /></button>
      </div>
    </section>
  );
}

export function ListeRepliques({ donnees, erreur, recharger, message, ajouter, retour, ...c }) {
  const { Entete, Erreur } = c;
  const [vue, setVue] = useState('programmees');
  const [cherche, setCherche] = useState('');
  const auj = new Date();
  const lignes = useMemo(() => {
    if (!donnees) return [];
    // De la veille jusqu'à dans un an : l'ordre dans lequel les gens les verront.
    return Array.from({ length: 366 }, (_, i) => decaler(auj, i - 1))
      .map(d => ({ d, cle: cleDe(d), p: donnees.calendrier[cleDe(d)] }))
      .filter((x, i, t) => x.p && t.findIndex(y => y.cle === x.cle) === i);
  }, [donnees]); // eslint-disable-line react-hooks/exhaustive-deps
  const f = sansAccents(cherche.trim());
  const garde = p => !f || sansAccents(p[0] + ' ' + p[1]).includes(f);
  const visibles = lignes.filter(x => garde(x.p));
  const reserve = (donnees?.reserve || []).map((p, i) => ({ p, i })).filter(x => garde(x.p));
  let mois = '';
  return (
    <div className="pile">
      <Entete titre="Répliques" retour={retour} />
      {message && <p className="remarque" role="status">{message}</p>}
      <Erreur msg={erreur} onRetry={recharger} />
      <div className="segment" role="tablist">
        <button type="button" role="tab" aria-selected={vue === 'programmees'} className={vue === 'programmees' ? 'on' : ''} onClick={() => setVue('programmees')}>Programmées</button>
        <button type="button" role="tab" aria-selected={vue === 'reserve'} className={vue === 'reserve' ? 'on' : ''} onClick={() => setVue('reserve')}>Réserve · {donnees?.reserve.length ?? '…'}</button>
      </div>
      <label className="champ"><span className="sr">Chercher</span>
        <input type="search" value={cherche} onChange={e => setCherche(e.target.value)} placeholder="Chercher un mot (frites, Noël…)" />
      </label>
      {!donnees && !erreur && <p className="doux">Chargement…</p>}
      {vue === 'programmees' ? (
        <div className="liste">
          {visibles.map(({ d, cle, p }, i) => {
            const m = d.toLocaleDateString('fr-FR', { month: 'long', year: d.getFullYear() !== auj.getFullYear() ? 'numeric' : undefined });
            const titre = m !== mois ? (mois = m) : null;
            const passe = i === 0 && cle === cleDe(decaler(auj, -1)) && !f;
            const ajd = cle === cleDe(auj);
            return [
              titre && <h2 key={'m' + cle} className="h t20 mois">{titre}</h2>,
              <button key={cle} type="button" className={'ligne replique' + (ajd ? ' auj' : '') + (passe ? ' passe' : '')}
                onClick={() => ajouter({ date: cle })} aria-label={`${jourLong(d)} : ${p[0]} Remplacer cette réplique`}>
                <span className="rq-date"><span>{d.toLocaleDateString('fr-FR', { weekday: 'short' })}</span><span className="h">{d.getDate()}</span></span>
                <span className="txt">{ajd && <span className="etiquette rq-auj">Aujourd'hui</span>}<span className="nom">{p[0]}</span><span className="rq-rep">{p[1]}</span></span>
              </button>,
            ];
          })}
          {donnees && !visibles.length && <p className="doux">Aucune réplique avec ce mot.</p>}
        </div>
      ) : (
        <div className="liste">
          {reserve.map(({ p, i }) => (
            <button key={i} type="button" className="ligne replique" onClick={() => ajouter({ q: p[0], r: p[1], origine: p })} aria-label={`${p[0]} Programmer cette réplique`}>
              <span className="txt"><span className="nom">{p[0]}</span><span className="rq-rep">{p[1]}</span></span>
            </button>
          ))}
          {donnees && !donnees.reserve.length && <p className="doux">La réserve est vide. Une réplique remplacée y est rangée, et tu peux y mettre des idées sans date.</p>}
        </div>
      )}
      <div className="barre-fixe"><button type="button" className="bouton" onClick={() => ajouter({})}>+ Ajouter une réplique</button></div>
    </div>
  );
}

export function FormReplique({ donnees, depart, envoyer, annuler, recharger, ...c }) {
  const { Entete, Erreur } = c;
  const demain = cleDe(decaler(new Date(), 1));
  const [q, setQ] = useState(depart.q || '');
  const [r, setR] = useState(depart.r || '');
  const [quand, setQuand] = useState('date');
  const [date, setDate] = useState(depart.date || demain);
  const [err, setErr] = useState('');
  const [enCours, setEnCours] = useState(false);
  const d = prochaine(date);
  const isoValue = `${d.getFullYear()}-${date}`;
  const remplacee = quand === 'date' ? donnees?.calendrier[date] : null;
  const pret = q.trim() && r.trim() && !enCours;
  const valider = async () => {
    setErr(''); setEnCours(true);
    try { await envoyer({ q: q.trim(), r: r.trim(), date: quand === 'date' ? date : null, origine: depart.origine || null }, quand === 'date' ? jourLong(d) : null); }
    catch (e) { setErr(e.message); setEnCours(false); if (e.delai) recharger?.(); }
  };
  return (
    <div className="ecran">
      <div className="pile">
        <Entete titre={depart.origine ? 'Programmer une réplique' : 'Nouvelle réplique'} retour={annuler} />
        <label className="champ"><span>La question (sérieuse)</span>
          <input value={q} onChange={e => setQ(e.target.value)} maxLength={160} placeholder="Tu as le sens de l'humour ?" />
        </label>
        <label className="champ"><span>La réponse (en cuisine)</span>
          <textarea rows={2} value={r} onChange={e => setR(e.target.value)} maxLength={220} placeholder="Oui, je fais rire les pâtes : elles se tordent." />
        </label>
        <fieldset className="champ"><legend>Quand ?</legend>
          <div className="liste">
            <div className={'option' + (quand === 'date' ? ' on' : '')}>
              <button type="button" onClick={() => setQuand('date')} aria-pressed={quand === 'date'}><span className="radio" /><span><b>À une date</b><span className="doux">{jourLong(d)}</span></span></button>
              {quand === 'date' && (
                <label className="champ dedans"><span className="sr">Date</span>
                  <input type="date" value={isoValue} onChange={e => e.target.value && setDate(e.target.value.slice(5))} />
                </label>
              )}
            </div>
            <div className={'option' + (quand === 'reserve' ? ' on' : '')}>
              <button type="button" onClick={() => setQuand('reserve')} aria-pressed={quand === 'reserve'}><span className="radio" /><span><b>Dans la réserve, sans date</b><span className="doux">Pour plus tard</span></span></button>
            </div>
          </div>
        </fieldset>
        {remplacee && (
          <p className="remarque"><b>Elle remplace celle du {jourLong(d)} :</b><br />« {remplacee[0]} — {remplacee[1]} »<br />Celle-ci part dans la réserve : rien n'est perdu.</p>
        )}
        {enCours && <p className="remarque" role="status">Envoi en cours : ça peut prendre jusqu'à 30 secondes. Ne quitte pas l'écran.</p>}
        <Erreur msg={err} />
      </div>
      <div className="barre">
        <button type="button" className="bouton clair" onClick={annuler}>Annuler</button>
        <button type="button" className="bouton" disabled={!pret} onClick={valider}>{enCours ? <><span className="tourne clair" aria-hidden="true" />Envoi…</> : err ? 'Réessayer' : quand === 'date' ? 'Programmer' : 'Mettre de côté'}</button>
      </div>
    </div>
  );
}
