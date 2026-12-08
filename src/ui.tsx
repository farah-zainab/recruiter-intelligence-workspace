import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { X, ArrowUpRight, CircleHelp } from 'lucide-react';
import type { ReactNode } from 'react';
import { pools, poolDetails } from './domain';
import type { Pool } from './domain';

export function PoolLabel({ pool }: { pool: Pool }) {
  return <span className={'pool-label pool-' + pools.indexOf(pool)}><i />{pool}</span>;
}

export function Header({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return <header className="page-header"><div><h1>{title}</h1><p>{description}</p></div>{actions && <div className="actions">{actions}</div>}</header>;
}

export function Empty({ title, detail }: { title: string; detail: string }) {
  return <div className="empty"><CircleHelp size={20} /><strong>{title}</strong><p>{detail}</p></div>;
}

export function Dialog({ title, onClose, drawer, wide, children }: { title: string; onClose: () => void; drawer?: boolean; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const previouslyFocused = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus();
    };
  }, []);
  return <dialog ref={ref} aria-labelledby="modal-heading" className={drawer ? 'drawer' : wide ? 'dialog dialog-wide' : 'dialog'} onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <motion.div className="modal-body" initial={{ opacity: 0, x: drawer ? 24 : 0 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .24 }}>
      <header className="modal-header"><h2 id="modal-heading">{title}</h2><button className="icon" aria-label="Close dialog" onClick={onClose}><X size={18}/></button></header>
      {children}
    </motion.div>
  </dialog>;
}

export function PoolCards({ counts, go }: { counts: Record<Pool, number>; go: (pool: Pool) => void }) {
  return <div className="pool-grid">{pools.map(pool => <button key={pool} className={'pool-card pool-' + pools.indexOf(pool)} onClick={() => go(pool)}
    aria-label={`View ${pool} candidates, ${counts[pool]}`}>
    <span className="pool-card-top"><PoolLabel pool={pool} /><ArrowUpRight size={14} /></span>
    <strong>{counts[pool]}</strong><small>{pool === 'Qualified' ? 'Meets role requirements' : pool === 'Surprise' ? 'Transferable strengths' : pool === 'Needs clarification' ? 'Evidence to follow up' : 'Documented gaps'}</small>
  </button>)}</div>;
}

export function PoolGuide() {
  return <div className="guide">{pools.map(pool => <div key={pool}><PoolLabel pool={pool}/><p>{poolDetails[pool]}</p></div>)}</div>;
}
