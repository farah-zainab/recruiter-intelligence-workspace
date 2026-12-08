import { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronRight, Circle, FileText, Minus, Search, Star, X } from 'lucide-react';
import { classify, evidenceFor, pools, poolCounts, poolDetails, states } from './domain';
import type { Candidate, Criterion, Evidence, EvidenceState, Job, Pool } from './domain';
import { Dialog, Empty, Header, PoolGuide, PoolLabel } from './ui';
import { Select, optionsOf } from './select';
import { MoveSelect } from './pipeline';
import { PdfView } from './applications';
import { log, moveCandidates, stageLabel } from './workflow';
import type { UpdateJob } from './workflow';

const indicators = [Check, Minus, Circle, X];
const PAGE_SIZE = 12;
const criterionLabels: Record<string, string> = { experience: 'Experience', systems: 'Design systems' };

function EvidenceIcon({ state, label }: { state: EvidenceState; label: string }) {
  const index = states.indexOf(state);
  const Icon = indicators[index];
  return <span className={'evidence-dot evidence-' + index} role="img" title={label + ' · ' + state} aria-label={label + ': ' + state}><Icon size={12}/></span>;
}

export function Avatar({ candidate }: { candidate: Candidate }) {
  return <span aria-hidden="true" className={'avatar avatar-' + candidate.name.charCodeAt(0) % 4}>{candidate.name.split(' ').map(part => part[0]).join('')}</span>;
}

export function CandidateTable({ rows, job, open, select, selected }: {
  rows: Candidate[]; job: Job; open: (id: string) => void; select?: (ids: string[]) => void; selected?: Set<string>;
}) {
  const ids = rows.map(row => row.id);
  const allSelected = ids.length > 0 && ids.every(id => selected?.has(id));
  const criteria = job.criteria.slice(0, 8);
  return <table className="candidate-table"><thead><tr>
    {select && <th className="check-col"><input type="checkbox" aria-label="Select all candidates on this page" checked={allSelected} onChange={() => select(ids)} /></th>}
    <th scope="col">Candidate</th><th scope="col" className="experience-col">Experience</th><th scope="col">Classification</th>
    {criteria.map(criterion => <th scope="col" className="evidence-col criterion-col" key={criterion.id}>
      <span className="criterion-abbr" tabIndex={0} aria-label={criterion.label} title={criterion.label}>
        {criterionLabels[criterion.id] ?? criterion.label}
        <span className="criterion-tooltip" aria-hidden="true">{criterion.label}</span>
      </span></th>)}<th scope="col" className="arrow-col"><span className="sr-only">Details</span></th>
  </tr></thead><tbody>
    {rows.map(candidate => <tr key={candidate.id} className={selected?.has(candidate.id) ? 'selected-row' : undefined}>
      {select && <td className="check-col"><input type="checkbox" aria-label={`Select ${candidate.name}`} checked={selected?.has(candidate.id) ?? false} onChange={() => select([candidate.id])}/></td>}
      <td><button className="candidate-name" onClick={() => open(candidate.id)}><Avatar candidate={candidate}/><span><strong>{candidate.name}</strong><small>{candidate.title}{candidate.stage && ` · ${stageLabel(job, candidate.stage)}`}</small></span></button>
        <details className="mobile-evidence"><summary>Quick evidence</summary><p>{candidate.years} years of experience</p>
          <ul>{job.criteria.slice(0, 6).map(criterion => <li key={criterion.id}>{criterion.label}: {evidenceFor(candidate, criterion).state}</li>)}</ul>
        </details></td>
      <td className="experience-col">{candidate.years} years</td>
      <td><PoolLabel pool={classify(candidate, job.criteria)}/></td>
      {criteria.map(criterion => <td className="evidence-col criterion-col" key={criterion.id}><EvidenceIcon label={criterion.label} state={evidenceFor(candidate, criterion).state}/></td>)}
      <td className="arrow-col"><button className="icon" aria-label={`Open details for ${candidate.name}`} onClick={() => open(candidate.id)}><ChevronRight size={16}/></button></td>
    </tr>)}
  </tbody></table>;
}

export function CandidateScreen({ job, pool, changePool, open, shortlist }: {
  job: Job; pool: Pool | 'All'; changePool: (pool: Pool | 'All') => void; open: (id: string) => void; shortlist: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [review, setReview] = useState<'all' | 'flagged' | 'inbox' | 'pipeline'>('all');
  const [sort, setSort] = useState<'review' | 'experience' | 'name' | 'priority'>('review');
  const [chosen, setChosen] = useState(new Set<string>());
  const [guide, setGuide] = useState(false);
  const [compare, setCompare] = useState(false);
  const counts = poolCounts(job);
  const limit = window.matchMedia('(max-width: 560px)').matches ? 2 : 3;
  const filtered = job.candidates.filter(candidate => (pool === 'All' || classify(candidate, job.criteria) === pool)
    && (review === 'all' || (review === 'flagged' ? candidate.reviewLater : review === 'inbox' ? !candidate.stage : !!candidate.stage))
    && `${candidate.name} ${candidate.title}`.toLowerCase().includes(query.trim().toLowerCase()));
  if (sort === 'experience') filtered.sort((a, b) => b.years - a.years || a.name.localeCompare(b.name));
  if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'priority') filtered.sort((a, b) => Number(!!b.priority) - Number(!!a.priority) || Number(!!a.reviewLater) - Number(!!b.reviewLater));
  const hiddenCount = [...chosen].filter(id => !filtered.some(candidate => candidate.id === id)).length;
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
      <button key={item} aria-pressed={pool === item} onClick={() => { changePool(item); setPage(0); }}><span>{item}</span> <small aria-hidden="true">{item === 'All' ? job.candidates.length : counts[item]}</small></button>)}</div>
    <section className="panel list-panel">
      <div className="list-tools"><label className="search"><Search size={16}/><input aria-label="Search candidates" placeholder="Search candidates…" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }}/></label>
        <Select label="Review status" value={review} options={[
          { value: 'all', label: 'Any review status' }, { value: 'flagged', label: 'Review later' },
          { value: 'inbox', label: 'Inbox' }, { value: 'pipeline', label: 'Has recruitment stage' },
        ]} onChange={value => { setReview(value); setPage(0); }}/>
        <Select label="Sort candidates" value={sort} options={[
          { value: 'review', label: 'Review order' }, { value: 'experience', label: 'Most experience' },
          { value: 'name', label: 'Name' }, { value: 'priority', label: 'Priority first' },
        ]} onChange={value => { setSort(value); setPage(0); }}/>
      </div>
      {rows.length ? <CandidateTable rows={rows} job={job} open={open} select={toggleSelection} selected={chosen}/> : <Empty title="No candidates to show" detail={job.candidates.length ? 'Try another search or classification.' : 'This job has no applications yet.'}/>}
      <div className="pagination"><small>{filtered.length ? `${shownPage * PAGE_SIZE + 1}–${Math.min((shownPage + 1) * PAGE_SIZE, filtered.length)} of ${filtered.length}` : '0 candidates'}</small><div className="actions">
        <button className="icon" aria-label="Previous page" disabled={shownPage === 0} onClick={() => setPage(shownPage - 1)}><ArrowLeft size={15}/></button>
        <button className="icon" aria-label="Next page" disabled={(shownPage + 1) * PAGE_SIZE >= filtered.length} onClick={() => setPage(shownPage + 1)}><ArrowRight size={15}/></button>
      </div></div>
    </section>
    {!!chosen.size && <div className="bulk"><strong>{chosen.size} selected{hiddenCount > 0 && <small> · {hiddenCount} hidden by filters</small>}</strong>
      <button className="button" disabled={chosen.size < 2 || chosen.size > limit} title={`Select 2–${limit} candidates to compare`} onClick={() => setCompare(true)}>Compare</button><button className="button" onClick={() => setChosen(new Set())}>Clear</button><button className="button primary" onClick={() => { shortlist([...chosen]); setChosen(new Set()); }}><Star size={15}/> Shortlist selected</button></div>}
    {compare && <Comparison job={job} candidates={[...chosen].slice(0, limit).flatMap(id => job.candidates.find(item => item.id === id) ?? [])} close={() => setCompare(false)}/>}
    {guide && <Dialog title="Candidate pools" onClose={() => setGuide(false)}><div className="modal-content"><PoolGuide/></div></Dialog>}
  </>;
}

function Comparison({ job, candidates, close }: { job: Job; candidates: Candidate[]; close: () => void }) {
  const [differences, setDifferences] = useState(false);
  const criteria = job.criteria.filter(criterion => !differences ||
    new Set(candidates.map(candidate => evidenceFor(candidate, criterion).state)).size > 1);
  return <Dialog title="Compare candidates" onClose={close} wide><div className="modal-content comparison">
    <label className="comparison-filter"><input type="checkbox" checked={differences} onChange={event => setDifferences(event.target.checked)}/> Show differences only</label>
    <div className="comparison-scroll"><table><thead><tr><th scope="col">Criterion</th>{candidates.map(candidate => <th scope="col" key={candidate.id}>{candidate.name}<small>{candidate.years ? `${candidate.years} years · ` : ''}{stageLabel(job, candidate.stage)}</small><PoolLabel pool={classify(candidate, job.criteria)}/></th>)}</tr></thead>
      <tbody>{criteria.map(criterion => <tr key={criterion.id}><th scope="row">{criterion.label}<small>{criterion.priority}</small></th>
        {candidates.map(candidate => { const evidence = evidenceFor(candidate, criterion); return <td key={candidate.id}><EvidenceIcon state={evidence.state} label={criterion.label}/><span>{evidence.state}</span><small>{evidence.excerpt}</small></td>; })}</tr>)}</tbody>
    </table></div>
    {!criteria.length && <p className="muted">{differences ? 'No differences in assessment status.' : 'No criteria set for this role.'}</p>}
  </div></Dialog>;
}

function EvidenceRow({ candidate, criterion, correct }: {
  candidate: Candidate; criterion: Criterion; correct: (criterion: Criterion, after: Evidence, reason: string) => void;
}) {
  const evidence = evidenceFor(candidate, criterion);
  const [expanded, setExpanded] = useState(evidence.state === 'Partially evidenced' || evidence.state !== 'Met' && ['Essential', 'Negotiable'].includes(criterion.priority));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(evidence);
  const [reason, setReason] = useState('');
  return <details className={`evidence-row ${evidence.state === 'Met' ? '' : 'evidence-attention'}`} open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary><ChevronDown size={14} className="evidence-chevron" aria-hidden="true"/><span><strong>{criterion.label}</strong><small>{criterion.priority}</small></span><span className="evidence-status"><EvidenceIcon state={evidence.state} label={criterion.label}/>{evidence.state}</span></summary>
    <div className="evidence-body"><dl className="evidence-fields">
      <div><dt>{evidence.state === 'Unknown' || evidence.state === 'Not met' ? 'Evidence gap' : 'Available evidence'}</dt><dd>{evidence.excerpt}</dd></div>
      {evidence.equivalent && <div><dt>Transferable capability</dt><dd>{evidence.equivalent}</dd></div>}
      {evidence.state !== 'Unknown' && <div><dt>Source</dt><dd>{evidence.source}{evidence.reference && ` · ${evidence.reference}`}</dd></div>}
    </dl>
      {!editing ? <button className="text-button evidence-correct" onClick={() => { setDraft(evidence); setReason(''); setEditing(true); }}>Correct {criterion.label}</button>
        : <form className="evidence-form" aria-label="Recruiter correction" onSubmit={event => { event.preventDefault(); if (!draft.excerpt.trim() || !reason.trim()) return; correct(criterion, draft, reason.trim()); setEditing(false); }}>
          <div className="workflow-row"><Select label="Assessment state" value={draft.state} options={optionsOf(states)} onChange={state => setDraft({ ...draft, state })}/>
            <Select label="Evidence source" value={draft.source} options={optionsOf(['Claimed', 'Documented', 'Independently verified'] as const)} onChange={source => setDraft({ ...draft, source })}/></div>
          <label>Evidence<input value={draft.excerpt} onChange={event => setDraft({ ...draft, excerpt: event.target.value })} required/></label>
          <label>Transferable evidence<input value={draft.equivalent ?? ''} onChange={event => setDraft({ ...draft, equivalent: event.target.value })}/></label>
          <label>Correction reason<input value={reason} onChange={event => setReason(event.target.value)} required/></label>
          <div className="actions"><button type="button" className="button" onClick={() => setEditing(false)}>Cancel</button><button className="button primary">Save correction</button></div>
        </form>}
      {candidate.corrections?.some(item => item.criterionId === criterion.id) && <details><summary>Correction history</summary>
        <ul className="activity-list">{candidate.corrections.filter(item => item.criterionId === criterion.id).map((item, index) => <li key={item.at + index}><span>{item.before.state} → {item.after.state} · {item.reason}</span><time dateTime={item.at}>{new Date(item.at).toLocaleString()}</time></li>)}</ul>
      </details>}
    </div>
  </details>;
}

export function CandidateDetail({ candidate, job, close, shortlist, update }: { candidate: Candidate; job: Job; close: () => void; shortlist: (ids: string[]) => void; update: UpdateJob }) {
  const [tab, setTab] = useState<'Overview' | 'Evidence' | 'CV'>('Overview');
  const pool = classify(candidate, job.criteria);
  const records = job.criteria.map(criterion => ({ criterion, evidence: evidenceFor(candidate, criterion) }));
  const gaps = records.filter(record => record.evidence.state !== 'Met' && ['Essential', 'Negotiable'].includes(record.criterion.priority));
  const strengths = records.filter(record => record.evidence.state === 'Met');
  const document = job.applications?.find(item => item.candidateId === candidate.id);
  function correct(criterion: Criterion, after: Evidence, reason: string) {
    update(current => log({ ...current, candidates: current.candidates.map(item => item.id !== candidate.id ? item : {
      ...item, corrections: [...(item.corrections ?? []), { criterionId: criterion.id, before: evidenceFor(item, criterion),
        after, reason, at: new Date().toISOString() }],
    }) }, `Corrected ${criterion.label} evidence for ${candidate.name}`));
  }
  return <Dialog title="Candidate details" drawer onClose={close}>
    <div className="drawer-intro"><Avatar candidate={candidate}/><div><h3>{candidate.name}</h3><p>{candidate.title}{candidate.years ? ` · ${candidate.years} years` : ''}</p></div></div>
    <div className="tabs drawer-tabs" aria-label="Candidate detail section">{(['Overview','Evidence','CV'] as const).map(item => <button key={item} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}</div>
    <div className="modal-content drawer-content">
      {tab === 'Overview' && <>
        <div className={`detail-pool ${pool === 'Surprise' ? 'surprise-insight' : ''}`}><PoolLabel pool={pool}/>
          {pool === 'Surprise'
            ? gaps.filter(({ evidence }) => evidence.equivalent).map(({ criterion, evidence }) => <p key={criterion.id}>
              <strong>{criterion.label}</strong> {evidence.state === 'Not met' ? 'is not met by the documented experience.' : 'is only partly supported by the available evidence.'} {evidence.equivalent}
            </p>)
            : <p>{pool === 'Qualified' && strengths.length ? `Evidence supports ${strengths.filter(item => ['Essential', 'Negotiable'].includes(item.criterion.priority)).map(item => item.criterion.label).join(', ')}.` : gaps.length
              ? `${gaps[0].criterion.label}: ${gaps[0].evidence.excerpt}` : poolDetails[pool]}</p>}
        </div>
        <section className="detail-section" aria-label="Criteria distribution"><h3>Criteria at a glance</h3>
          <div className="criteria-segments" aria-hidden="true">{states.map((state, index) => {
            const count = records.filter(record => record.evidence.state === state).length;
            return count > 0 && <span key={state} className={'evidence-' + index} style={{ flex: count }}/>;
          })}</div>
          <div className="detail-criteria">{states.map((state, index) => <span key={state}><i className={'evidence-' + index}/>{records.filter(record => record.evidence.state === state).length} {state.toLowerCase()}</span>)}</div>
        </section>
        {!!strengths.length && <section className="detail-section"><h3>Relevant strengths</h3><div className="evidence-overview-list">
          {strengths.map(({ criterion, evidence }) => <details key={criterion.id}><summary><ChevronRight size={13}/>{criterion.label}<small>{evidence.source}</small></summary><p>{evidence.excerpt}</p></details>)}
        </div></section>}
        {!!gaps.length && <section className="detail-section"><h3>Requirement gaps</h3><div className="evidence-overview-list">
          {gaps.map(({ criterion, evidence }) => <details key={criterion.id}><summary><ChevronRight size={13}/>{criterion.label}<small>{evidence.state}</small></summary><p>{evidence.excerpt}</p></details>)}
        </div></section>}
        {!!gaps.length && <section className="detail-section follow-up"><h3>Suggested follow-up</h3>
          <p>{gaps[0].evidence.equivalent ? `How did the documented work compare with direct experience in ${gaps[0].criterion.label}?`
            : `What example or material can confirm ${gaps[0].criterion.label}${gaps[0].criterion.minYears !== undefined ? ` over at least ${gaps[0].criterion.minYears} years` : ''}?`}</p>
          {gaps.length > 1 && <details><summary>More follow-up questions</summary>
            {gaps.slice(1).map(({ criterion }) => <p key={criterion.id}>What evidence can confirm {criterion.label}?</p>)}
          </details>}
        </section>}
        <div className="drawer-stage"><div><h3>Recruitment stage</h3><p>{candidate.stage ? stageLabel(job, candidate.stage) : 'Awaiting recruiter review'}</p></div>
          <button className="text-button" onClick={() => setTab('CV')}>{document ? 'Open original CV' : 'View synthetic CV'}</button>
        </div>
      </>}
      {tab === 'Evidence' && <><p className="note">Source labels distinguish claims, documented use and recruiter-recorded verification.</p>
        {records.map(({ criterion }) => <EvidenceRow key={criterion.id} candidate={candidate} criterion={criterion} correct={correct}/>)}</>}
      {tab === 'CV' && (document ? <PdfView application={document}/> : <><div className="notice"><FileText size={16}/>Synthetic CV extract</div>
        <div className="cv"><h3>{candidate.name}</h3><p>{candidate.title} · {candidate.years} years in design</p><ul>{Object.values(candidate.evidence).filter(item => item.state !== 'Unknown').map(item => <li key={item.excerpt}>{item.excerpt}</li>)}</ul></div></>)}
    </div>
    <div className="drawer-footer"><button className="button" aria-pressed={!!candidate.reviewLater} onClick={() => update(current => log({ ...current, candidates: current.candidates.map(item => item.id === candidate.id ? { ...item, reviewLater: !item.reviewLater } : item) }, `Updated review flag for ${candidate.name}`))}>{candidate.reviewLater ? 'Marked to review' : 'Review later'}</button>
      <MoveSelect job={job} name="Move candidate" onMove={stage => update(current => moveCandidates(current, [candidate.id], stage))}/>
      <button className="button primary" disabled={!!candidate.stage} onClick={() => shortlist([candidate.id])}><Star size={15}/>{candidate.stage ? stageLabel(job, candidate.stage) : 'Shortlist candidate'}</button></div>
  </Dialog>;
}
