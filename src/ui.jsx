// Éléments d'interface partagés : icône, feuille du bas (Sheet).
import { useEffect } from 'react';

export function Icon({ d, size = 20, fill = 'none', stroke = 'currentColor', sw = 2.75, style }) {
  const paths = Array.isArray(d) ? d : [d];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={sw}
      strokeLinecap="round" strokeLinejoin="round" style={style} aria-hidden="true">
      {paths.filter(Boolean).map((p, i) => <path key={i} d={p} />)}
    </svg>
  );
}

export const CloseIcon = props => <Icon d="M18 6 6 18M6 6l12 12" {...props} />;

export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 50, background: 'color-mix(in srgb, var(--color-neutral-900) 45%, transparent)', display: 'flex', alignItems: 'flex-end', animation: 'screen-in .15s ease-out' }}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}
        style={{ width: '100%', maxHeight: '88%', overflowY: 'auto', background: 'var(--color-bg)', borderRadius: '32px 32px 0 0', padding: '12px 22px', paddingBottom: 'max(24px, calc(12px + var(--bottom-safe)))', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ width: 44, height: 5, borderRadius: 999, background: 'var(--color-neutral-300)', alignSelf: 'center' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 className="h" style={{ fontSize: 22, margin: 0 }}>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer"><CloseIcon /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
