import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronRight, Circle, FileText, Minus, Search, Star, X } from 'lucide-react';
import { classify, evidenceFor, pools, poolDetails, states } from './domain';
import type { Candidate, EvidenceState, Job, Pool } from './domain';
import { Dialog, Empty, Header, PoolGuide, PoolLabel } from './ui';

const indicators = [Check, Minus, Circle, X];
const PAGE_SIZE = 12;

function EvidenceIcon({ state, label }: { state: EvidenceState; label: string }) {
  const index = states.indexOf(state);
  const Icon = indicators[index];
  return <span className={'evidence-dot evidence-' + index} title={label + ' · ' + state} aria-label={label + ': ' + state}><Icon size={12}/></span>;
}

export function Avatar({ candidate }: { candidate: Candidate }) {
  return <span aria-hidden="true" className={'avatar avatar-' + candidate.name.charCodeAt(0) % 4}>{candidate.name.split(' ').map(part => part[0]).join('')}</span>;
}

export function CandidateTable({ rows, job, open, select, selected }: {
  rows: Candidate[]; job: Job; open: (id: string) => void; select?: (ids: string[]) => void; selected?: Set<string>;
}) {
  const ids = rows.map(row => row.id);
  const allSelected = ids.length > 0 && ids.every(id => selected?.has(id));
  return <table className="candidate-table"><thead><tr>
    {select && <th className="check-col"><input type="checkbox" aria-label="Select all candidates on this page" checked={allSelected} onChange={() => select(ids)} /></th>}
    <th scope="col">Candidate</th><th scope="col" className="experience-col">Experience</th><th scope="col">Classification</th>
    <th scope="col" className="evidence-col">Criteria</th><th scope="col" className="arrow-col"><span className="sr-only">Details</span></th>
  </tr></thead><tbody>
    {rows.map(candidate => <tr key={candidate.id} className={selected?.has(candidate.id) ? 'selected-row' : undefined}>
      {select && <td className="check-col"><input type="checkbox" aria-label={`Select ${candidate.name}`} checked={selected?.has(candidate.id) ?? false} onChange={() => select([candidate.id])}/></td>}
      <td><button className="candidate-name" onClick={() => open(candidate.id)}><Avatar candidate={candidate}/><span><strong>{candidate.name}</strong><small>{candidate.title}{candidate.stage && ` · ${candidate.stage}`}</small></span></button>
        <details className="mobile-evidence"><summary>Quick evidence</summary><p>{candidate.years} years of experience</p>
          <ul>{job.criteria.slice(0, 6).map(criterion => <li key={criterion.id}>{criterion.label}: {evidenceFor(candidate, criterion).state}</li>)}</ul>
        </details></td>
      <td className="experience-col">{candidate.years} years</td>
      <td><PoolLabel pool={classify(candidate, job.criteria)}/></td>
      <td className="evidence-col"><div className="evidence-icons">{job.criteria.slice(0, 6).map(criterion => <EvidenceIcon key={criterion.id} label={criterion.label} state={evidenceFor(candidate, criterion).state}/>)}</div></td>
      <td className="arrow-col"><button className="icon" aria-label={`Open details for ${candidate.name}`} onClick={() => open(candidate.id)}><ChevronRight size={16}/></button></td>
    </tr>)}
  </tbody></table>;
}

export function CandidateScreen({ job, pool, changePool, open, shortlist }: {
  job: Job; pool: Pool | 'All'; changePool: (pool: Pool | 'All') => void; open: (id: string) => void; shortlist: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<'review' | 'experience'>('review');
  const [chosen, setChosen] = useState(new Set<string>());
  const [guide, setGuide] = useState(false);
  const filtered = job.candidates.filter(candidate => (pool === 'All' || classify(candidate, job.criteria) === pool)
    && `${candidate.name} ${candidate.title}`.toLowerCase().includes(query.trim().toLowerCase()));
  if (sort === 'experience') filtered.sort((a, b) => b.years - a.years || a.name.localeCompare(b.name));
  const shownPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / PAGE_SIZE) - 1));
  const rows = filtered.slice(shownPage * PAGE_SIZE, (shownPage + 1) * PAGE_SIZE);
  function toggleSelection(ids: string[]) {
    const next = new Set(chosen);
    const remove = ids.every(id => next.has(id));
    ids.forEach(id => remove ? next.delete(id) : next.add(id));
    setChosen(next);
  }
  return <><Header title="Candidates" description="Review role-specific evidence and decide who moves forward." actions={<button className="button" onClick={() => setGuide(true)}>About candidate pools <ArrowUpRight size={14}/></button>}/>
    <div className="tabs filter-tabs" aria-label="Filter by classification">{(['All', ...pools] as const).map(item =>
      <button key={item} aria-pressed={pool === item} onClick={() => { changePool(item); setPage(0); setChosen(new Set()); }}>{item}</button>)}</div>
    <section className="panel list-panel">
      <div className="list-tools"><label className="search"><Search size={16}/><input aria-label="Search candidates" placeholder="Search candidates…" value={query} onChange={event => { setQuery(event.target.value); setPage(0); setChosen(new Set()); }}/></label>
        <label className="sort"><ArrowDown size={14}/><select aria-label="Sort candidates" value={sort} onChange={event => { setSort(event.target.value as typeof sort); setPage(0); }}><option value="review">Review order</option><option value="experience">Most experience</option></select><ChevronDown size={13}/></label>
      </div>
      {rows.length ? <CandidateTable rows={rows} job={job} open={open} select={toggleSelection} selected={chosen}/> : <Empty title="No candidates to show" detail={job.candidates.length ? 'Try another search or classification.' : 'This job has no applications yet.'}/>}
      <div className="pagination"><small>{filtered.length ? `${shownPage * PAGE_SIZE + 1}–${Math.min((shownPage + 1) * PAGE_SIZE, filtered.length)} of ${filtered.length}` : '0 candidates'}</small><div className="actions">
        <button className="icon" aria-label="Previous page" disabled={shownPage === 0} onClick={() => setPage(shownPage - 1)}><ArrowLeft size={15}/></button>
        <button className="icon" aria-label="Next page" disabled={(shownPage + 1) * PAGE_SIZE >= filtered.length} onClick={() => setPage(shownPage + 1)}><ArrowRight size={15}/></button>
      </div></div>
    </section>
    {!!chosen.size && <div className="bulk"><strong>{chosen.size} selected</strong><button className="button" onClick={() => setChosen(new Set())}>Clear</button><button className="button primary" onClick={() => { shortlist([...chosen]); setChosen(new Set()); }}><Star size={15}/> Shortlist selected</button></div>}
    {guide && <Dialog title="Candidate pools" onClose={() => setGuide(false)}><div className="modal-content"><PoolGuide/></div></Dialog>}
  </>;
}

export function CandidateDetail({ candidate, job, close, shortlist }: { candidate: Candidate; job: Job; close: () => void; shortlist: (ids: string[]) => void }) {
  const [tab, setTab] = useState<'Overview' | 'Evidence' | 'CV'>('Overview');
  const pool = classify(candidate, job.criteria);
  return <Dialog title="Candidate details" drawer onClose={close}>
    <div className="drawer-intro"><Avatar candidate={candidate}/><div><h3>{candidate.name}</h3><p>{candidate.title} · {candidate.years} years</p></div></div>
    <div className="tabs drawer-tabs" aria-label="Candidate detail section">{(['Overview','Evidence','CV'] as const).map(item => <button key={item} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}</div>
    <div className="modal-content drawer-content">
      {tab === 'Overview' && <><div className="detail-pool"><PoolLabel pool={pool}/><p>{poolDetails[pool]}</p></div>
        <h3>Recruitment stage</h3><p>{candidate.stage ?? 'Awaiting recruiter review'}</p><p className="muted note">Simulated assessment from fictional CV evidence.</p></>}
      {tab === 'Evidence' && <><p className="note">Documented CV use and self-reported claims are shown separately. Neither is independent verification.</p>
        {job.criteria.length === 0 && <p>No criteria have been set for this role.</p>}
        <div className="evidence-list">{job.criteria.map(criterion => {
          const evidence = evidenceFor(candidate, criterion);
          return <article key={criterion.id}><div><strong>{criterion.label}</strong><small>{criterion.priority}</small></div>
            <span className="evidence-status"><EvidenceIcon state={evidence.state} label={criterion.label}/>{evidence.state}</span>
            <p>{evidence.excerpt}</p>{evidence.equivalent && <p>Transferable evidence: {evidence.equivalent}</p>}
            {evidence.state !== 'Unknown' && <small>{evidence.source} in synthetic CV</small>}
          </article>;
        })}</div></>}
      {tab === 'CV' && <><div className="notice"><FileText size={16}/>Synthetic CV extract. PDF viewing is planned for Pass 02.</div>
        <div className="cv"><h3>{candidate.name}</h3><p>{candidate.title} · {candidate.years} years in design</p><ul>{Object.values(candidate.evidence).filter(item => item.state !== 'Unknown').map(item => <li key={item.excerpt}>{item.excerpt}</li>)}</ul></div></>}
    </div>
    <div className="drawer-footer"><button className="button" onClick={close}>Close</button><button className="button primary" disabled={!!candidate.stage} onClick={() => shortlist([candidate.id])}><Star size={15}/>{candidate.stage ? candidate.stage : 'Shortlist candidate'}</button></div>
  </Dialog>;
}
