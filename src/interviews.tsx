import { useState } from 'react';
import { Header, PoolLabel } from './ui';
import { Ellipsis, Star } from 'lucide-react';
import { classify } from './domain';
import { Select, optionsOf } from './select';
import { defaultPlan, log, moveCandidates, rounds } from './workflow';
import type { UpdateJob } from './workflow';
import type { InterviewPlan, Job } from './domain';

export function Interviews({ job, update, open }: { job: Job; update: UpdateJob; open: (id: string) => void }) {
  const [round, setRound] = useState(rounds[0]);
  const [candidateId, setCandidateId] = useState('');
  const [message, setMessage] = useState('');
  const plan = job.interviews?.[round] ?? defaultPlan;
  const full = plan.allocated.length >= plan.capacity;
  const choices = job.candidates.filter(candidate => !['Hired', 'Rejected', 'Withdrawn'].includes(candidate.stage ?? '') && !plan.allocated.includes(candidate.id))
    .sort((a, b) => Number(!!b.priority) - Number(!!a.priority) || a.name.localeCompare(b.name));
  function change(patch: Partial<InterviewPlan>) {
    update(current => ({ ...current, interviews: { ...current.interviews, [round]: { ...(current.interviews?.[round] ?? defaultPlan), ...patch } } }));
  }
  function allocate(id: string) {
    if (full || !id) return;
    update(current => {
      const currentPlan = current.interviews?.[round] ?? defaultPlan;
      if (currentPlan.allocated.length >= currentPlan.capacity || currentPlan.allocated.includes(id)) return current;
      const moved = moveCandidates(current, [id], round);
      return log({ ...moved, interviews: { ...moved.interviews, [round]: { ...currentPlan,
        allocated: [...currentPlan.allocated, id], reserves: currentPlan.reserves.filter(item => item !== id) } } }, `Allocated an interview in ${round}`);
    });
    setCandidateId('');
    setMessage('Interview allocated.');
  }
  function reserve() {
    if (!candidateId || plan.reserves.includes(candidateId)) return;
    change({ reserves: [...plan.reserves, candidateId] });
    setCandidateId('');
    setMessage('Candidate added to reserves.');
  }
  const formatMinutes = (minutes: number) => minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  return <><Header title="Interview Planning" description="Allocate time and keep reserves for each interview round."/>
    <div className="panel workflow-panel">
      <div className="interview-settings">
        <div><span>Interview round</span><Select label="Interview round" value={round} options={optionsOf(rounds)} onChange={value => { setRound(value); setCandidateId(''); setMessage(''); }}/></div>
        <label>Maximum interviews<input aria-label="Maximum interviews" type="number" min="0" max="350" value={plan.capacity} onChange={event => change({ capacity: Math.max(0, Math.min(350, Math.trunc(event.target.valueAsNumber || 0))) })}/></label>
        <label>Minutes per interview<input aria-label="Minutes per interview" type="number" min="5" max="480" value={plan.duration} onChange={event => change({ duration: Math.max(5, Math.min(480, Math.trunc(event.target.valueAsNumber || 5))) })}/></label>
      </div>
      <div className="interview-planner-metrics"><div>
        <div className="capacity-label"><strong>{plan.allocated.length} / {plan.capacity} allocated</strong><span>{Math.max(0, plan.capacity - plan.allocated.length)} slots left</span></div>
        <progress aria-label="Interview capacity used" max={Math.max(1, plan.capacity)} value={Math.min(plan.capacity, plan.allocated.length)}/>
      </div><div className="planned-time"><strong>{formatMinutes(plan.allocated.length * plan.duration)}</strong><span> / {formatMinutes(plan.capacity * plan.duration)} planned</span></div></div>
      <div className="duration-presets" aria-label="Duration presets">{[15, 30, 45, 60, 90].map(minutes =>
        <button key={minutes} className="button" aria-pressed={plan.duration === minutes} onClick={() => change({ duration: minutes })}>{minutes} min</button>)}</div>
      {full && <p className="warning" role="status">{plan.allocated.length > plan.capacity ? 'Allocations exceed capacity.' : 'Interview capacity reached.'} Increase capacity or remove an allocation to add another.</p>}
      <div className="workflow-row interview-add"><Select label="Interview candidate" value={candidateId}
        options={[{ value: '', label: 'Choose candidate' }, ...choices.map(candidate => ({ value: candidate.id, label: candidate.name }))]} onChange={setCandidateId}/>
        <button className="button primary" disabled={!candidateId || full} onClick={() => allocate(candidateId)}>Allocate interview</button>
        <button className="button" disabled={!candidateId || plan.reserves.includes(candidateId)} onClick={reserve}>Add to reserves</button>
      </div>
      {message && <p className="muted" role="status">{message}</p>}
      <p className="muted">Allocating moves a candidate to this round. Removing an allocation frees time and leaves their recruitment stage in place.</p>
    </div>
    {([{ title: 'Allocated candidates', ids: plan.allocated, key: 'allocated' }, { title: 'Reserve candidates', ids: plan.reserves, key: 'reserves' }] as const).map(section =>
      <section className="overview-section" key={section.key}><h2>{section.title}</h2><div className="panel workflow-panel">
        {section.ids.map(id => {
          const candidate = job.candidates.find(item => item.id === id);
          if (!candidate) return null;
          return <div key={id} className="workflow-row interview-person">
            <div className="interview-identity"><button className="candidate-name" onClick={() => open(id)}><strong>{candidate.name}</strong></button>
              <small>{candidate.title}{candidate.years ? ` · ${candidate.years} years` : ''}</small></div>
            <PoolLabel pool={classify(candidate, job.criteria)}/>
            {candidate.priority && <Star size={13} className="card-priority" aria-label="Priority candidate" role="img"/>}
            <details className="interview-person-menu"><summary className="icon" aria-label={`Actions for ${candidate.name}`}><Ellipsis size={16}/></summary>
              <div className="card-menu-items">
                <button className="button" aria-pressed={!!candidate.priority} onClick={() => update(current => ({ ...current, candidates: current.candidates.map(item => item.id === id ? { ...item, priority: !item.priority } : item) }))}>{candidate.priority ? 'Remove priority' : 'Prioritize'}</button>
                {section.key === 'reserves' && <button className="button" disabled={full || ['Hired', 'Rejected', 'Withdrawn'].includes(candidate.stage ?? '')} onClick={() => allocate(id)}>Allocate</button>}
                <button className="button" onClick={() => change({ [section.key]: section.ids.filter(item => item !== id) })}>Remove</button>
              </div></details>
          </div>;
        })}
        {!section.ids.length && <p className="compact-empty muted">{section.key === 'reserves' ? 'No reserves yet' : 'No interviews allocated'}</p>}
      </div></section>)}
  </>;
}
