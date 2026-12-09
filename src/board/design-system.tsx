import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Braces, GripVertical, RotateCcw } from 'lucide-react';
import type { CSSProperties } from 'react';
import { pools, seedWorkspace } from '../domain';
import type { Job } from '../domain';
import { MoveSelect, Pipeline } from '../pipeline';
import { Dialog, PoolLabel } from '../ui';
import { defaultPipeline, stageLabel } from '../workflow';
import { CandidateCard, StageBadge } from './components';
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
const example = { name: 'Theo Bennett', title: 'Product Designer', years: 7, priority: true };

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
  const [gap, setGap] = useState<number>();
  const defaultGap = Number.parseInt(values['control-gap'] ?? '4', 10);
  const currentGap = gap ?? defaultGap;
  useEffect(() => {
    if (!root.current) return;
    const style = getComputedStyle(root.current);
    const names = [...colorGroups.flatMap(group => group.tokens), ...measurements];
    setValues(Object.fromEntries(names.map(name => [name, style.getPropertyValue(`--board-${name}`).trim()])));
  }, []);

  return <div ref={root} className="ds">
    <header className="ds-topbar"><div><Braces size={17}/><span>Recruiter Workspace</span></div><a className="button" href="/"><ArrowLeft size={14}/> Back to workspace</a></header>
    <div className="ds-layout">
      <nav className="ds-nav" aria-label="Design system sections">{sections.map(section => <a key={section} href={'#' + slug(section)}>{section}</a>)}</nav>
      <main className="ds-main">
        <header className="ds-intro"><h1>Recruiter Workspace Design System</h1>
          <p>Shared foundations, components and interaction patterns for evidence-led recruitment.</p>
          <small>Built into a functioning recruitment prototype with fictional candidates and simulated assessment.</small>
        </header>
        <section id="foundations" className="ds-section"><h2>Foundations</h2><p>The board uses CSS custom properties for surfaces, states, and spacing. Names below use the shared board prefix. Values are read from the live stylesheet.</p>
          {colorGroups.map(group => <div key={group.title} className="ds-foundation"><h3>{group.title}</h3><div className="ds-swatches">
            {group.tokens.map(name => <div className="ds-swatch" key={name}><span style={{ backgroundColor: `var(--board-${name})` }} aria-hidden="true"/>
              <div><code title={`--board-${name}`}>{name}</code><small>{values[name]}</small></div></div>)}
          </div></div>)}
          <div className="ds-foundation"><h3>Spacing, shape and feedback</h3><dl className="ds-measures">{measurements.map(name => <div key={name}>
            <dt><code>{name}</code></dt><dd>{values[name]}</dd>
          </div>)}</dl></div>
          <div className="ds-example ds-foundation-preview">
            <div className="ds-gap-preview"><i/><i/></div><span>Column gap</span>
            <div className="pipeline-card">Card surface and border</div>
            <span className="button ds-focus-preview">Focus ring example</span>
          </div>
        </section>

        <section id="components" className="ds-section"><h2>Components</h2><p>These are the components used by the hiring pipeline.</p>
          <div className="ds-component-grid">
            <article><h3>CandidateCard</h3><p>Shows candidate identity, experience and assessment. The pipeline adds sorting and passes its action callbacks.</p>
              <div className="ds-example"><CandidateCard candidate={example} pool="Surprise" selected dragHandle={<span className="icon"><GripVertical size={15}/></span>}/></div>
              <small>Default, selected, priority, drag source and drag overlay.</small>
              <code>candidate · pool · selected · actions · dragHandle</code>
            </article>
            <article><h3>StageBadge</h3><p>Labels the recruiter-assigned stage. Keep it independent of the assessment.</p>
              <div className="ds-example ds-badges">{defaultPipeline.slice(0, 4).map(stage => <StageBadge key={stage.id} stage={stage}/>)}</div>
              <small>Stage label and palette slot, including custom stage labels.</small>
              <code>stage: &#123; label, color &#125;</code>
            </article>
            <article><h3>PoolLabel</h3><p>Names an evidence-based classification with a dot and a text label.</p>
              <div className="ds-example ds-badges">{pools.map(pool => <PoolLabel key={pool} pool={pool}/>)}</div>
              <small>One variant per candidate pool. Moving a card preserves its classification.</small>
              <code>pool: Pool</code>
            </article>
            <article><h3>Board controls</h3><p>Buttons and disclosure controls expose board actions. The move combobox offers a keyboard and touch alternative to dragging.</p>
              <MoveControlExample/>
              <small>Tab to a control. Use arrow keys and Enter in the move menu.</small>
            </article>
          </div>
          <div className="ds-foundation"><h3>Illustrative interaction states</h3><div className="ds-state-grid">
            <div><span>Hover</span><div className="pipeline-card ds-hover-preview">Candidate card</div></div>
            <div><span>Dragging</span><CandidateCard candidate={example} pool="Surprise" dragging/></div>
            <div><span>Valid drop target</span><div className="pipeline-column stage-1 drop-target ds-drop-preview"><StageBadge stage={defaultPipeline[1]}/></div></div>
          </div></div>
        </section>

        <section id="playground" className="ds-section"><Playground/></section>

        <section id="token-propagation" className="ds-section"><h2>Token propagation</h2><p>Adjust one semantic gap. The drag handle and candidate name spread apart, and the stage dot moves away from its label.</p>
          <div className="ds-token-controls"><label>Control gap <input type="range" min="2" max="24" value={currentGap} onChange={event => setGap(Number(event.target.value))}/></label>
            <output>{currentGap}px</output><button className="button" onClick={() => setGap(undefined)}><RotateCcw size={14}/> Reset gap</button>
          </div>
          <div className="ds-example ds-token-demo" style={{ '--board-control-gap': `${currentGap}px` } as CSSProperties}>
            <CandidateCard candidate={example} pool="Surprise" dragHandle={<span className="icon" aria-hidden="true"><GripVertical size={15}/></span>}/>
            <StageBadge stage={defaultPipeline[1]}/>
          </div>
          <small className="ds-note">This override applies only to the two examples above.</small>
        </section>

        <section id="engineering-rules" className="ds-section"><h2>Engineering rules</h2>
          <ol className="ds-rules"><li>Use semantic tokens for board colors, including inline styles and arbitrary utility values.</li><li>Reuse shared components and interaction patterns.</li><li>Keep hiring stage independent of candidate classification.</li><li>Provide a keyboard- and touch-operable alternative to drag-and-drop.</li><li>Keep examples connected to production components.</li></ol>
          <div className="ds-command"><code>npm run check:tokens</code><span>Checks board source for raw hexadecimal colors and reports the file and line.</span></div>
        </section>
      </main>
    </div>
  </div>;
}
