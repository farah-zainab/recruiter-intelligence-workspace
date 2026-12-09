import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Braces, RotateCcw } from 'lucide-react';
import { seedWorkspace } from '../domain';
import type { Job } from '../domain';
import { MoveSelect, Pipeline } from '../pipeline';
import { Dialog } from '../ui';
import { defaultPipeline, stageLabel } from '../workflow';
import { CandidateCard, StageBadge } from './components';
import { ComponentExamples, TokenPropagation, ValidationSandbox, example } from './showcase-examples';
import './design-system.css';

const sections = ['Foundations', 'Components', 'Playground', 'Token propagation', 'Engineering rules'];
const slug = (section: string) => section.toLowerCase().replaceAll(' ', '-');
const colorGroups = [
  { title: 'Interface', tokens: ['surface', 'card-surface', 'text', 'text-secondary', 'border', 'focus-ring', 'hover-border', 'selected-border'] },
  { title: 'Classification', tokens: ['status-qualified', 'status-surprise', 'status-clarification', 'status-low-alignment'] },
  { title: 'Recruitment stages', tokens: ['stage-shortlisted', 'stage-screening', 'stage-interview-1', 'stage-interview-2', 'stage-final', 'stage-offer', 'stage-hired'] },
];
const measurements = [
  'column-gap', 'card-gap', 'control-gap', 'card-padding', 'card-radius', 'column-radius', 'column-tint', 'drop-tint', 'drag-opacity',
];
function Measurement({ name, value }: { name: string; value: string }) {
  const token = `var(--board-${name})`;
  return <div>
    <dt><code>{name}</code></dt><dd>{value}</dd>
    {name.endsWith('-gap') && <span className="ds-measure-gap" style={{ gap: token }} aria-hidden="true"><i/><i/></span>}
    {name.endsWith('-radius') && <span className="ds-measure-radius" style={{ borderRadius: token }} aria-hidden="true"/>}
    {name === 'card-padding' && <span className="ds-measure-padding" style={{ padding: token }} aria-hidden="true"><i/></span>}
  </div>;
}

function createPlayground(): Job {
  const [job] = seedWorkspace().jobs;
  const pipeline = defaultPipeline.slice(0, 3);
  const candidates = job.candidates.slice(0, 6).map((candidate, index) => ({ ...candidate, stage: pipeline[Math.floor(index / 2)].id }));
  return { ...job, id: 'design-system-playground', positions: 1, pipeline, candidates };
}

function MoveControlExample() {
  const [job] = useState(createPlayground);
  const [stage, setStage] = useState<string | undefined>('Shortlisted');
  return <div className="ds-example ds-control-example">
    <MoveSelect job={job} name="Move fictional example" onMove={setStage}/>
    <span role="status">{stageLabel(job, stage)}</span>
    <a className="text-button" href="#playground">Try on the board <ArrowUpRight size={14}/></a>
  </div>;
}

function Playground() {
  const [job, setJob] = useState(createPlayground);
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState<string>();
  const candidate = job.candidates.find(item => item.id === open);
  return <>
    <div className="ds-section-heading"><div><h2>Interaction playground</h2><p>Drag a card or open its actions to move, select, or prioritize it. Changes here stay in this demo.</p></div>
      <button className="button" onClick={() => { setJob(createPlayground()); setVersion(version + 1); setOpen(undefined); }}><RotateCcw size={14}/> Reset playground</button>
    </div>
    <div className="ds-example ds-playground"><Pipeline embedded key={version} job={job} update={setJob} open={setOpen}/></div>
    {candidate && <Dialog title={candidate.name} onClose={() => setOpen(undefined)}>
      <div className="modal-content"><p>{candidate.title} · {candidate.years} years</p><p>Stage: {stageLabel(job, candidate.stage)}</p><p>Fictional playground record.</p></div>
    </Dialog>}
  </>;
}

export function DesignSystem() {
  const root = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [active, setActive] = useState(() => location.hash.slice(1) || 'foundations');
  const defaultGap = Number.parseInt(values['control-gap'] ?? '4', 10);
  useEffect(() => {
    const ids = sections.map(slug);
    const targets = ids.flatMap(id => document.getElementById(id) ?? []);
    const syncScroll = () => {
      const current = [...targets].reverse().find(section => section.getBoundingClientRect().top <= 72);
      const atEnd = document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 2;
      setActive(atEnd ? ids[ids.length - 1] : current?.id ?? ids[0]);
    };
    const syncHash = () => {
      const id = location.hash.slice(1);
      if (ids.includes(id)) setActive(id);
      else syncScroll();
    };
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll);
    window.addEventListener('hashchange', syncHash);
    syncHash();
    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
      window.removeEventListener('hashchange', syncHash);
    };
  }, []);
  useEffect(() => {
    if (!root.current) return;
    const style = getComputedStyle(root.current);
    const names = [...colorGroups.flatMap(group => group.tokens), ...measurements];
    setValues(Object.fromEntries(names.map(name => [name, style.getPropertyValue(`--board-${name}`).trim()])));
  }, []);

  return <div ref={root} className="ds">
    <header className="ds-topbar"><div><Braces size={17}/><span>Recruiter Workspace</span></div><a className="button" href="/"><ArrowLeft size={14}/> Back to workspace</a></header>
    <div className="ds-layout">
      <nav className="ds-nav" aria-label="Design system sections">{sections.map(section => <a key={section} href={'#' + slug(section)} aria-current={active === slug(section) ? 'location' : undefined}>{section}</a>)}</nav>
      <main className="ds-main">
        <header className="ds-intro"><h1>Recruiter Workspace Design System</h1>
          <p>Shared foundations, components and interaction patterns for evidence-led recruitment.</p>
          <small>Explore tokens, production components, a fictional hiring board, and the same CSS color check used by the CLI.</small>
        </header>
        <section id="foundations" className="ds-section"><h2>Foundations</h2><p>The board uses CSS custom properties for surfaces, states, and spacing. Names below use the shared board prefix. Values are read from the live stylesheet.</p>
          {colorGroups.map(group => <div key={group.title} className="ds-foundation"><h3>{group.title}</h3><div className="ds-swatches">
            {group.tokens.map(name => <div className="ds-swatch" key={name}><span style={{ backgroundColor: `var(--board-${name})` }} aria-hidden="true"/>
              <div><code title={`--board-${name}`}>{name}</code><small>{values[name]}</small></div></div>)}
          </div></div>)}
          <div className="ds-foundation"><h3>Spacing, shape and feedback</h3><dl className="ds-measures">{measurements.map(name => <Measurement key={name} name={name} value={values[name]}/>)}</dl></div>
          <div className="ds-example ds-foundation-preview">
            <div className="pipeline-card">Card surface and border</div>
            <span className="button ds-focus-preview">Focus ring example</span>
          </div>
        </section>

        <section id="components" className="ds-section"><h2>Components</h2><p>These are the components used by the hiring pipeline.</p>
          <ComponentExamples moveControl={<MoveControlExample/>}/>
          <div className="ds-foundation"><h3>Illustrative interaction states</h3><div className="ds-state-grid">
            <div><span>Hover</span><div className="ds-hover-preview"><CandidateCard candidate={example} pool="Surprise"/></div></div>
            <div><span>Drag source</span><CandidateCard candidate={example} pool="Surprise" dragging/></div>
            <div><span>Drag overlay</span><CandidateCard candidate={example} pool="Surprise" overlay/></div>
            <div><span>Valid drop target</span><div className="pipeline-column stage-1 drop-target ds-drop-preview"><StageBadge stage={defaultPipeline[1]}/></div></div>
          </div></div>
        </section>

        <section id="playground" className="ds-section"><Playground/></section>

        <section id="token-propagation" className="ds-section"><TokenPropagation original={defaultGap}/></section>

        <section id="engineering-rules" className="ds-section"><h2>Engineering rules</h2>
          <ol className="ds-rules"><li>Use semantic tokens for board colors, including inline styles and arbitrary utility values.</li><li>Reuse shared components and interaction patterns.</li><li>Keep hiring stage independent of candidate classification.</li><li>Provide a keyboard- and touch-operable alternative to drag-and-drop.</li><li>Keep examples connected to production components.</li></ol>
          <div className="ds-command"><code>npm run check:tokens</code><span>Reports raw hexadecimal colors in configured board CSS declarations and selected TSX attributes.</span></div>
          <ValidationSandbox/>
        </section>
      </main>
    </div>
  </div>;
}
