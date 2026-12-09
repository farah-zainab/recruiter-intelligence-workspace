import { Ellipsis, Star } from 'lucide-react';
import type { CSSProperties, ReactNode, Ref } from 'react';
import type { Candidate, PipelineStage, Pool } from '../domain';
import { PoolLabel } from '../ui';

export function StageBadge({ stage }: { stage: Pick<PipelineStage, 'label' | 'color'> }) {
  return <span className={`stage-badge stage-${stage.color}`}>{stage.label}</span>;
}

type CardActions = {
  open: () => void;
  toggleSelection: () => void;
  togglePriority: () => void;
  moveControl: ReactNode;
};

export function CandidateCard({ candidate, pool, selected = false, dragging = false, overlay = false, cardRef, style, dragHandle, actions }: {
  candidate: Pick<Candidate, 'name' | 'title' | 'years' | 'priority'>;
  pool: Pool;
  selected?: boolean;
  dragging?: boolean;
  overlay?: boolean;
  cardRef?: Ref<HTMLElement>;
  style?: CSSProperties;
  dragHandle?: ReactNode;
  actions?: CardActions;
}) {
  return <article ref={cardRef} className={`pipeline-card ${selected ? 'marked' : ''} ${overlay ? 'drag-overlay' : ''}`}
    style={style} data-dragging={dragging || undefined} aria-hidden={overlay || undefined}>
    <div className="card-title">{dragHandle}
      {actions ? <button className="candidate-name" onClick={actions.open}><strong>{candidate.name}</strong></button>
        : <span className="candidate-name"><strong>{candidate.name}</strong></span>}
      {candidate.priority && <Star size={13} className="card-priority" aria-label="Priority candidate" role="img"/>}
      {actions && <details className="card-menu" onKeyDown={event => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.stopPropagation();
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}>
        <summary className="icon" aria-label={`Actions for ${candidate.name}`}><Ellipsis size={16}/></summary>
        <div className="card-menu-items">
          <button className="button" onClick={actions.open}>Review candidate</button>
          <button className="button" aria-pressed={!!candidate.priority} onClick={actions.togglePriority}>{candidate.priority ? 'Remove priority' : 'Prioritize'}</button>
          <label><input type="checkbox" checked={selected} onChange={actions.toggleSelection} aria-label={`Select ${candidate.name}`}/> Select candidate</label>
          {actions.moveControl}
        </div>
      </details>}
    </div>
    <p>{candidate.title}{candidate.years ? ` · ${candidate.years} years` : ''}</p>
    <PoolLabel pool={pool}/>
  </article>;
}
