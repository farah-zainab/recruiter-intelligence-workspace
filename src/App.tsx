import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, BriefcaseBusiness, CalendarDays, Check, ChevronDown, ChevronRight, CircleHelp, FileStack, FlaskConical, GitPullRequest, LayoutGrid, MapPin, Menu, PanelLeftClose, Plus, Settings2, SlidersHorizontal, Target, UsersRound, X } from 'lucide-react';
import { CandidateDetail, CandidateScreen, CandidateTable } from './candidates';
import { CreateJob, CriteriaScreen } from './criteria';
import { poolCounts, seedWorkspace, stages } from './domain';
import type { Criterion, Job, Pool, Workspace } from './domain';
import { readWorkspace, saveWorkspace } from './storage';
import { Dialog, Empty, Header, PoolCards, PoolGuide } from './ui';

const jobNav = [
  { title: 'Overview', icon: LayoutGrid },
  { title: 'Hiring Criteria', icon: SlidersHorizontal },
  { title: 'Applications', icon: FileStack },
  { title: 'Candidates', icon: UsersRound },
  { title: 'Hiring Pipeline', icon: GitPullRequest },
  { title: 'Interviews', icon: CalendarDays },
] as const;
type JobScreen = typeof jobNav[number]['title'];
type Screen = JobScreen | 'All Jobs' | 'Create Job';
const mobileNav: JobScreen[] = ['Overview', 'Candidates', 'Hiring Pipeline', 'Interviews'];

function Overview({ job, go, open, onPool, showGuide }: { job: Job; go: (screen: Screen) => void; open: (id: string) => void; onPool: (pool: Pool) => void; showGuide: () => void }) {
  const count = poolCounts(job);
  const hired = job.candidates.filter(candidate => candidate.stage === 'Hired').length;
  return <>
    <Header title="Job Overview" description="Review candidate evidence and track recruitment progress." actions={<><button className="button" onClick={() => go('Hiring Criteria')}><SlidersHorizontal size={15}/> Hiring criteria</button><button className="button primary" onClick={() => go('Candidates')}>Review candidates <ArrowRight size={15}/></button></>}/>
    <div className="role-strip"><div className="role-icon"><BriefcaseBusiness size={19}/></div><div className="role-ident"><h2>{job.title}</h2><div className="role-meta">{job.team && <span>{job.team}</span>}{job.location && <span><MapPin size={13}/>{job.location}</span>}<span>{job.positions} open {job.positions === 1 ? 'position' : 'positions'}</span></div></div><span className="applications-total"><FileStack size={15}/><strong>{job.candidates.length}</strong> applications</span></div>
    <section className="overview-section" aria-labelledby="pool-heading">
      <div className="section-head"><div><h2 id="pool-heading">Candidate pools</h2><p>Grouped by evidence against the current hiring criteria.</p></div><button className="text-button" onClick={showGuide}><CircleHelp size={15}/> How pools work</button></div>
      <PoolCards counts={count} go={onPool} />
    </section>
    <section className="overview-section" aria-labelledby="progress-heading">
      <div className="section-head"><div><h2 id="progress-heading">Hiring progress</h2><p>Recruiter decisions across the hiring stages.</p></div><button className="text-button" onClick={() => go('Hiring Pipeline')}>View pipeline <ChevronRight size={15}/></button></div>
      <div className="progress-grid"><div className="panel milestones"><div className="minor-heading"><GitPullRequest size={15}/> Recruitment milestones</div>
        <div className="milestone-track">{stages.map((stage, index) => {
          const inStage = job.candidates.filter(candidate => candidate.stage === stage).length;
          return <div key={stage} className={'milestone stage-' + index}><div className="stage-line"/><strong>{inStage}</strong><small>{stage}</small></div>;
        })}</div>
      </div><div className="panel target"><div className="minor-heading"><Target size={15}/> Hiring target</div><div className="target-value"><strong>{hired}</strong><span> / {job.positions} hired</span></div>
        <progress value={Math.min(hired, job.positions)} max={job.positions} aria-label="Hiring target completion"/>
      </div></div>
    </section>
    <section className="overview-section overview-candidates" aria-labelledby="recent-heading"><div className="section-head"><div><h2 id="recent-heading">Candidates to review</h2><p>Applications awaiting a recruitment decision.</p></div><button className="text-button" onClick={() => go('Candidates')}>View all candidates <ChevronRight size={15}/></button></div>
      <div className="panel">{job.candidates.some(candidate => !candidate.stage) ? <CandidateTable rows={job.candidates.filter(candidate => !candidate.stage).slice(0, 5)} job={job} open={open}/> : <Empty title="No candidates awaiting review" detail="New applications will appear here."/>}</div>
    </section>
  </>;
}

export function App() {
  const [workspace, setWorkspace] = useState<Workspace>(seedWorkspace);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [screen, setScreen] = useState<Screen>('Overview');
  const [jobId, setJobId] = useState('senior-product-designer');
  const [pool, setPool] = useState<Pool | 'All'>('All');
  const [candidateId, setCandidateId] = useState<string>();
  const [modal, setModal] = useState<'guide' | 'settings' | 'reset'>();
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [message, setMessage] = useState('');
  const pendingWrite = useRef(Promise.resolve());
  const main = useRef<HTMLElement>(null);
  const closeMenu = useRef<HTMLButtonElement>(null);
  const openMenu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (menu) closeMenu.current?.focus();
  }, [menu]);

  function dismissMenu() {
    setMenu(false);
    openMenu.current?.focus();
  }

  useEffect(() => {
    let active = true;
    readWorkspace().then(saved => { if (active && saved?.jobs.length) setWorkspace(saved); })
      .catch(() => { if (active) setStorageError(true); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!ready) return;
    pendingWrite.current = pendingWrite.current.then(() => saveWorkspace(workspace)).catch(() => setStorageError(true));
  }, [ready, workspace]);

  const job = workspace.jobs.find(item => item.id === jobId) ?? workspace.jobs[0];
  const candidate = job.candidates.find(item => item.id === candidateId);
  const contextual = screen !== 'All Jobs' && screen !== 'Create Job';

  function navigate(next: Screen) {
    setScreen(next);
    setMenu(false);
    setCandidateId(undefined);
    setPool('All');
    setMessage('');
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }
  function chooseJob(id: string) { setJobId(id); navigate('Overview'); }
  function updateJob(update: (current: Job) => Job) {
    setWorkspace(current => ({ jobs: current.jobs.map(item => item.id === job.id ? update(item) : item) }));
  }
  function shortlist(ids: string[]) {
    const eligible = new Set(job.candidates.filter(item => !item.stage && ids.includes(item.id)).map(item => item.id));
    updateJob(current => ({ ...current, candidates: current.candidates.map(item => eligible.has(item.id) && !item.stage ? { ...item, stage: 'Shortlisted' } : item) }));
    setMessage(eligible.size ? `${eligible.size} ${eligible.size === 1 ? 'candidate' : 'candidates'} shortlisted.` : 'The selected candidates already have a recruitment stage.');
  }
  function apply(criteria: Criterion[]) {
    updateJob(current => ({ ...current, criteria }));
    setMessage('Hiring criteria applied.');
  }

  return <div className={`shell ${collapsed ? 'collapsed' : ''}`}>
    <a className="skip" href="#main">Skip to content</a>
    {menu && <button className="mobile-backdrop" aria-label="Close navigation" onClick={dismissMenu} tabIndex={-1}/>}
    <aside className={`sidebar ${menu ? 'mobile-open' : ''}`} aria-label="Workspace sidebar" onKeyDown={event => { if (menu && event.key === 'Escape') dismissMenu(); }}>
      <div className="brand"><div className="brand-icon"><BriefcaseBusiness size={17}/></div><div><strong>Recruiter Intelligence</strong><small>Workspace</small></div><button className="icon collapse-button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}><PanelLeftClose size={16}/></button></div>
      <button className="icon mobile-close" aria-label="Close menu" ref={closeMenu} onClick={dismissMenu}><X size={17}/></button>
      <nav className="global-nav" aria-label="Workspace">
        <button aria-label="All Jobs" aria-current={screen === 'All Jobs' ? 'page' : undefined} onClick={() => navigate('All Jobs')}><BriefcaseBusiness size={16}/> <span>All Jobs</span></button>
        <button aria-label="Create Job" aria-current={screen === 'Create Job' ? 'page' : undefined} onClick={() => navigate('Create Job')}><Plus size={16}/> <span>Create Job</span></button>
        <button aria-label="Settings" onClick={() => { setMenu(false); setModal('settings'); }}><Settings2 size={16}/> <span>Settings</span></button>
      </nav>
      <div className="job-switch"><label htmlFor="active-job">Selected job</label><div><select id="active-job" value={job.id} onChange={event => chooseJob(event.target.value)}>{workspace.jobs.map(item => <option value={item.id} key={item.id}>{item.title}</option>)}</select><ChevronDown size={14}/></div></div>
      <nav aria-label="Selected job" className="job-nav">{jobNav.map(({ title, icon: Icon }) => <button key={title} aria-label={title} aria-current={screen === title ? 'page' : undefined} onClick={() => navigate(title)}><Icon size={16}/> <span>{title}</span></button>)}</nav>
      <div className="sidebar-bottom"><FlaskConical size={16}/><div><strong>Demo workspace</strong><small>Fictional candidate data</small></div></div>
    </aside>
    <div className="workspace">
      <div className="topbar"><button className="icon menu-button" ref={openMenu} aria-label="Open navigation" aria-expanded={menu} onClick={() => setMenu(true)}><Menu size={19}/></button>
        <div className="breadcrumbs"><button onClick={() => navigate('All Jobs')}>Jobs</button><ChevronRight size={13}/>{contextual && <><button className="job-crumb" onClick={() => navigate('Overview')}>{job.title}</button><ChevronRight size={13}/></>}<span>{screen}</span></div>
        <span className="demo-tag"><FlaskConical size={13}/> <span>Simulated assessment</span></span>
      </div>
      <main className="main" id="main" ref={main} tabIndex={-1}>
        {storageError && <p className="warning" role="alert">Browser storage is unavailable. Changes may be lost on refresh.</p>}
        {!ready ? <div className="notice" role="status">Loading workspace…</div> : <>
          {screen === 'All Jobs' && <><Header title="All Jobs" description="Open a role to review its applicants and hiring progress." actions={<button className="button primary" onClick={() => navigate('Create Job')}><Plus size={16}/> Create job</button>}/>
            <div className="panel jobs-list">{workspace.jobs.map(item => <button className="job-row" key={item.id} onClick={() => chooseJob(item.id)}><span className="role-icon"><BriefcaseBusiness size={18}/></span><span className="job-row-title"><strong>{item.title}</strong><small>{[item.team, item.location].filter(Boolean).join(' · ') || 'No team or location set'}</small></span><span className="job-count">{item.candidates.length} applications</span><span className="job-count">{item.positions} open</span><ChevronRight size={16}/></button>)}</div></>}
          {screen === 'Create Job' && <CreateJob cancel={() => navigate('All Jobs')} create={newJob => { setWorkspace(current => ({ jobs: [...current.jobs, newJob] })); chooseJob(newJob.id); setMessage('Job created.'); }}/>}
          {screen === 'Overview' && <Overview job={job} go={navigate} open={setCandidateId} onPool={next => { navigate('Candidates'); setPool(next); }} showGuide={() => setModal('guide')}/>}
          {screen === 'Hiring Criteria' && <CriteriaScreen key={job.id} job={job} apply={apply}/>}
          {screen === 'Candidates' && <CandidateScreen key={job.id} job={job} pool={pool} changePool={setPool} open={setCandidateId} shortlist={shortlist}/>}
          {screen === 'Applications' && <><Header title="Applications" description="Review the applications associated with this role."/><div className="notice"><ArrowDownToLine size={17}/> PDF upload and processing are planned for Pass 02.</div>
            {job.candidates.length ? <div className="panel applications-summary"><FileStack size={20}/><div><h2>{job.candidates.length} synthetic applications</h2><p>Open the candidate list to review the available evidence.</p></div><button className="button" onClick={() => navigate('Candidates')}>View candidates <ArrowRight size={14}/></button></div> : <Empty title="No applications yet" detail="PDF intake will be available in Pass 02."/>}</>}
          {screen === 'Hiring Pipeline' && <><Header title="Hiring Pipeline" description="Track recruiter-led progression across recruitment stages."/><div className="notice"><GitPullRequest size={17}/> Stage editing and candidate movement are planned for Pass 02.</div><div className="panel stage-summary">{stages.map((stage, index) => <div key={stage} className={'stage-' + index}><i/><strong>{stage}</strong><span>{job.candidates.filter(item => item.stage === stage).length}</span></div>)}</div></>}
          {screen === 'Interviews' && <><Header title="Interview Planning" description="Plan interview capacity and prioritize candidates."/><div className="panel"><Empty title="Interview planning is coming in Pass 02" detail="Capacity, rounds and reserve candidates will be configured by the recruiter."/></div></>}
        </>}
        {message && <div className="toast" role="status"><Check size={16}/>{message}<button className="icon" aria-label="Dismiss message" onClick={() => setMessage('')}><X size={15}/></button></div>}
      </main>
    </div>
    {contextual && <nav className="bottom-nav" aria-label="Mobile job navigation">{jobNav.filter(entry => mobileNav.includes(entry.title)).map(({ title, icon: Icon }) =>
      <button key={title} aria-current={screen === title ? 'page' : undefined} onClick={() => navigate(title)}><Icon size={17}/>{title === 'Hiring Pipeline' ? 'Pipeline' : title}</button>)}</nav>}
    {candidate && <CandidateDetail key={candidate.id} candidate={candidate} job={job} close={() => setCandidateId(undefined)} shortlist={shortlist}/>}
    {modal === 'guide' && <Dialog title="Candidate pools" onClose={() => setModal(undefined)}><div className="modal-content"><PoolGuide/></div></Dialog>}
    {modal === 'settings' && <Dialog title="Workspace settings" onClose={() => setModal(undefined)}><div className="modal-content"><h3>Demo data</h3><p>Jobs, criteria and recruitment decisions are stored in this browser.</p><button className="button danger" onClick={() => setModal('reset')}>Reset demo</button></div></Dialog>}
    {modal === 'reset' && <Dialog title="Reset demo?" onClose={() => setModal(undefined)}><div className="modal-content"><p>This replaces local jobs, edits and recruitment decisions with the original fictional data.</p><div className="actions"><button className="button" onClick={() => setModal('settings')}>Cancel</button><button className="button primary" onClick={() => { setWorkspace(seedWorkspace()); chooseJob('senior-product-designer'); setModal(undefined); setMessage('Demo restored.'); }}>Restore original demo</button></div></div></Dialog>}
  </div>;
}
