import { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react';
import { classify, poolCounts, pools, priorities, sampleCriteria } from './domain';
import type { Criterion, Job, Priority } from './domain';
import { Dialog, Header, PoolLabel } from './ui';

function CriteriaRows({ criteria, setCriteria }: { criteria: Criterion[]; setCriteria: (items: Criterion[]) => void }) {
  function change(index: number, patch: Partial<Criterion>) {
    setCriteria(criteria.map((item, position) => position === index ? { ...item, ...patch } : item));
  }
  return <div className="criteria-editor">
    <div className="criteria-grid criteria-labels"><span>Criterion</span><span>Priority</span><span /></div>
    {criteria.map((criterion, index) => <div className="criteria-grid" key={criterion.id}>
      <div className="criterion-name"><input aria-label={`Criterion ${index + 1}`} value={criterion.label} onChange={event => change(index, { label: event.target.value })} />
        {criterion.minYears !== undefined && <label className="year-input"><input aria-label="Minimum years" type="number" min="0" max="60" value={criterion.minYears} onChange={event => change(index, { minYears: Math.max(0, Math.min(60, Number(event.target.value))) })} /> years minimum</label>}</div>
      <select aria-label={`Priority ${index + 1}`} value={criterion.priority} onChange={event => change(index, { priority: event.target.value as Priority })}>{priorities.map(priority => <option key={priority}>{priority}</option>)}</select>
      <button className="icon" aria-label={`Remove criterion ${index + 1}`} onClick={() => setCriteria(criteria.filter((_, position) => position !== index))}><Trash2 size={15}/></button>
    </div>)}
    <button className="button" onClick={() => setCriteria([...criteria, { id: crypto.randomUUID(), label: '', priority: 'Negotiable' }])}><Plus size={15} /> Add criterion</button>
  </div>;
}

function clean(criteria: Criterion[]) {
  return criteria.map(item => ({ ...item, label: item.label.trim() })).filter(item => item.label);
}

export function CriteriaScreen({ job, apply }: { job: Job; apply: (criteria: Criterion[]) => void }) {
  const [draft, setDraft] = useState(job.criteria);
  const [preview, showPreview] = useState(false);
  const changed = JSON.stringify(draft) !== JSON.stringify(job.criteria);
  const normalized = clean(draft).map(item => {
    const original = job.criteria.find(criterion => criterion.id === item.id);
    // A changed requirement needs new evidence. Priority and threshold edits keep the original evidence.
    return original && original.label.toLowerCase() !== item.label.toLowerCase()
      ? { ...item, id: 'revised-' + item.id, minYears: undefined }
      : item;
  });
  const before = poolCounts(job);
  const after = poolCounts(job, normalized);
  const shifted = job.candidates.filter(candidate => classify(candidate, normalized) !== classify(candidate, job.criteria)).length;
  return <>
    <Header title="Hiring Criteria" description="Define the evidence that matters for this role." actions={<><button className="button" disabled={!changed} onClick={() => setDraft(job.criteria)}>Discard changes</button><button className="button primary" disabled={!changed || normalized.length !== draft.length} onClick={() => showPreview(true)}>Preview impact <ArrowRight size={15}/></button></>}/>
    <section className="panel form-panel"><div className="section-head"><div><h2>Assessment criteria</h2><p>Preview changes before applying them. Renamed requirements need fresh evidence.</p></div><span className="meta">{changed ? 'Unapplied draft' : `${draft.length} criteria`}</span></div>
      <CriteriaRows criteria={draft} setCriteria={setDraft}/>
      {normalized.length !== draft.length && <p className="warning" role="status">Name each criterion before previewing changes.</p>}
    </section>
    <section className="priority-guide"><h2>How priorities work</h2><dl><div><dt>Essential</dt><dd>Requires documented evidence before qualification.</dd></div><div><dt>Negotiable</dt><dd>Documented equivalent experience can address a gap.</dd></div><div><dt>Bonus</dt><dd>Highlights desirable additional experience.</dd></div><div><dt>Optional</dt><dd>Missing evidence does not disadvantage a candidate.</dd></div></dl></section>
    {preview && <Dialog title="Criteria impact" onClose={() => showPreview(false)}><div className="modal-content"><p>{shifted} of {job.candidates.length} candidates would change pools. Recruitment stages remain independent.</p>
      <div className="impact">{pools.map(pool => <div key={pool}><PoolLabel pool={pool}/><span>{before[pool]} → <strong>{after[pool]}</strong></span></div>)}</div>
      <div className="actions"><button className="button" onClick={() => showPreview(false)}>Back to draft</button><button className="button primary" onClick={() => { apply(normalized); setDraft(normalized); showPreview(false); }}>Apply criteria</button></div>
    </div></Dialog>}
  </>;
}

export function CreateJob({ create, cancel }: { create: (job: Job) => void; cancel: () => void }) {
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [team, setTeam] = useState('');
  const [location, setLocation] = useState('');
  const [positions, setPositions] = useState('1');
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const validPositions = Number.isInteger(Number(positions)) && Number(positions) >= 1 && Number(positions) <= 999;
  const steps = ['Role details', 'Hiring criteria', 'Review and create'];
  return <><Header title="Create Job" description="Set up a role and the evidence you want to review."/>
    <ol className="steps">{steps.map((label, index) => <li key={label} aria-current={index === step ? 'step' : undefined}><span>{index + 1}</span>{label}</li>)}</ol>
    <section className="panel form-panel">
      <div className="section-head"><h2>{steps[step]}</h2></div>
      {step === 0 && <div className="role-fields">
        <label>Job title <input value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Senior Product Designer" maxLength={100} /></label>
        <label>Open positions <input type="number" min="1" max="999" value={positions} onChange={event => setPositions(event.target.value)}/></label>
        <label>Team <input value={team} onChange={event => setTeam(event.target.value)} placeholder="Optional" maxLength={80}/></label>
        <label>Location <input value={location} onChange={event => setLocation(event.target.value)} placeholder="Optional" maxLength={80}/></label>
      </div>}
      {step === 1 && <><p className="form-note">Add role-specific criteria now, or complete them after creating the job.</p>
        {!criteria.length && <button className="button" onClick={() => setCriteria(sampleCriteria.map(criterion => ({ ...criterion })))}>Use product design example</button>}
        <CriteriaRows criteria={criteria} setCriteria={setCriteria}/></>}
      {step === 2 && <div className="review"><strong>{title.trim()}</strong><p>{[team.trim(), location.trim(), `${positions} open ${Number(positions) === 1 ? 'position' : 'positions'}`].filter(Boolean).join(' · ')}</p>
        {criteria.length ? <ul>{clean(criteria).map(criterion => <li key={criterion.id}>{criterion.label} <span>{criterion.priority}</span></li>)}</ul> : <p>No criteria added yet.</p>}</div>}
      <div className="form-footer"><button className="button" onClick={() => step === 0 ? cancel() : setStep(step - 1)}><ArrowLeft size={15}/>{step === 0 ? 'Cancel' : 'Back'}</button>
        <button className="button primary" disabled={step === 0 ? !title.trim() || !validPositions : step === 1 && clean(criteria).length !== criteria.length}
          onClick={() => step < 2 ? setStep(step + 1) : create({ id: crypto.randomUUID(), title: title.trim(), team: team.trim(), location: location.trim(), positions: Number(positions), criteria: clean(criteria), candidates: [] })}>{step === 2 ? 'Create job' : 'Continue'} <ArrowRight size={15}/></button>
      </div>
    </section></>;
}
