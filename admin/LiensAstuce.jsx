// Écran Modifier : l'astuce et ses recettes liées (recherche d'une recette, ajout, retrait).
import { useEffect, useMemo, useRef, useState } from 'react';
import { ajouterLien, nomDansTexte, placer } from './liens.js';

const sansAccents = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function ChampAstuce({ valeur, changer, recettes, idRecette, ...c }) {
  const { Ico, I, Vignette, jolieDate, estEnLigne } = c;
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef(null);
  const bouton = useRef(null);
  const selection = useRef('');
  const ouvrir = () => {
    const z = zone.current;
    selection.current = z ? z.value.slice(z.selectionStart, z.selectionEnd) : '';
    setOuvert(true);
  };
  const fermer = () => { setOuvert(false); bouton.current?.focus(); };
  const retirer = id => changer({ ...valeur, liens: valeur.liens.filter(l => l.id !== id) });
  return (
    <div className="champ astuce-champ">
      <label className="champ"><span>Astuce</span>
        <textarea ref={zone} rows={5} value={valeur.texte} onChange={e => changer({ ...valeur, texte: e.target.value })} /></label>
      {valeur.liens.length > 0 && <span className="gras petit-txt">Recettes liées</span>}
      {placer(valeur.texte, valeur.liens).map(({ lien, pos }) => {
        const r = (recettes || []).find(x => x.id === lien.id);
        const nom = r?.name || lien.texte;
        return (
          <div key={lien.id} className="ligne">
            <Vignette img={r?.img} data={r?.imgData} />
            <div className="txt"><span className="nom">{nom}</span>
              <span className="doux">{pos ? `Lien sur « ${lien.texte} »` : `« ${lien.texte} » n'est plus dans l'astuce : « Voir aussi : ${nom} » sera ajouté à la fin.`}</span>
              {r && !estEnLigne(r) && <span className="doux">À venir : le lien apparaîtra le {jolieDate(r.added)}</span>}
            </div>
            <button type="button" className="rond" aria-label={`Retirer le lien vers ${nom}`} onClick={() => retirer(lien.id)}><Ico d={I.x} size={18} /></button>
          </div>
        );
      })}
      <button ref={bouton} type="button" className="bouton clair petit" onClick={ouvrir}><Ico d={I.plus} size={18} />Lier une recette</button>
      {ouvert && <ChoixRecette {...c} valeur={valeur} fermer={fermer} idRecette={idRecette} recettes={recettes}
        choisir={r => { changer(ajouterLien(valeur, r, selection.current)); fermer(); }} />}
    </div>
  );
}

function ChoixRecette({ valeur, recettes, idRecette, choisir, fermer, ...c }) {
  const { Ico, I, Entete, Vignette, jolieDate, estEnLigne } = c;
  const [q, setQ] = useState('');
  useEffect(() => {
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const echap = e => { if (e.key === 'Escape') fermer(); };
    addEventListener('keydown', echap);
    return () => { document.body.style.overflow = avant; removeEventListener('keydown', echap); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { reperees, autres } = useMemo(() => {
    const libres = (recettes || []).filter(r => r.id !== idRecette && !valeur.liens.some(l => l.id === r.id))
      .sort((x, y) => x.name.localeCompare(y.name, 'fr'));
    const pris = placer(valeur.texte, valeur.liens).map(x => x.pos).filter(Boolean);
    const rep = libres.filter(r => nomDansTexte(valeur.texte, r.name, pris));
    return { reperees: rep, autres: libres.filter(r => !rep.includes(r)) };
  }, [recettes, valeur, idRecette]);
  const mots = sansAccents(q).split(/\s+/).filter(Boolean);
  const garde = r => mots.every(m => sansAccents(r.name).includes(m));
  const ligne = r => (
    <button key={r.id} type="button" className="ligne" onClick={() => choisir(r)} aria-label={`Lier ${r.name}`}>
      <Vignette img={r.img} data={r.imgData} />
      <div className="txt"><span className="nom">{r.name}</span><span className="doux">{estEnLigne(r) ? (r.cats || []).join(', ') : `À venir · ${jolieDate(r.added)}`}</span></div>
      <Ico d={I.plus} size={18} color="#587062" />
    </button>
  );
  const a = reperees.filter(garde), b = autres.filter(garde);
  return (
    <div className="feuille" role="dialog" aria-modal="true" aria-label="Lier une recette">
      <div className="pile">
        <Entete titre="Lier une recette" retour={fermer} />
        <label className="champ fixe"><span className="sr">Rechercher</span>
          <input type="search" autoFocus placeholder="Rechercher une recette" value={q} onChange={e => setQ(e.target.value)} /></label>
        {a.length > 0 && <><span className="gras petit-txt">Repérées dans ton astuce</span><div className="liste">{a.map(ligne)}</div>
          {b.length > 0 && <span className="gras petit-txt">Toutes les recettes</span>}</>}
        <div className="liste">{b.map(ligne)}</div>
        {!recettes ? <p className="doux">La liste des recettes n'est pas encore chargée.</p> : !a.length && !b.length && <p className="doux">Aucune recette avec ces mots.</p>}
      </div>
    </div>
  );
}
