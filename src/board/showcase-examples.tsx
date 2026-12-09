import { useState } from 'react';
import { GripVertical, RotateCcw } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { pools } from '../domain';
import type { Pool } from '../domain';
import { PoolLabel } from '../ui';
import { defaultPipeline } from '../workflow';
import { CandidateCard, StageBadge } from './components';
import { validateCss } from './token-validation.mjs';
import type { ColorViolation } from './token-validation.mjs';

export const example = { name: 'Theo Bennett', title: 'Product Designer', years: 7, priority: true };

export function CopyCode({ code, label }: { code: string; label: string }) {
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setMessage('Copied.');
    } catch {
      setMessage('Select the code to copy it manually.');
    }
  }

  return <div className="ds-code">
    <pre tabIndex={0}><code>{code}</code></pre>
    <div><button className="button" onClick={copy} aria-label={`Copy ${label}`}>Copy</button>
      <span role="status">{message}</span></div>
  </div>;
}

function ComponentDoc({ name, source, purpose, children, guidance, access, code }: {
  name: string;
  source: string;
  purpose: string;
  children: ReactNode;
  guidance: string;
  access: string;
  code: string;
}) {
  return <article>
    <h3>{name}</h3>
    <code className="ds-source">{source}</code>
    <p>{purpose}</p>
    {children}
    <p>{guidance}</p>
    <p><strong>Accessibility</strong> {access}</p>
    <CopyCode code={code} label={`${name} example`}/>
  </article>;
}

export function ComponentExamples({ moveControl }: { moveControl: ReactNode }) {
  const [pool, setPool] = useState<Pool>('Surprise');
  const [selected, setSelected] = useState(false);
  const [priority, setPriority] = useState(true);
  const [stageId, setStageId] = useState(defaultPipeline[1].id);
  const [label, setLabel] = useState('');
  const [labelPool, setLabelPool] = useState<Pool>('Qualified');
  const stage = defaultPipeline.find(item => item.id === stageId) ?? defaultPipeline[1];
  const badgeLabel = label.trim() || stage.label;

  return <div className="ds-component-grid">
    <ComponentDoc name="CandidateCard" source="src/board/components.tsx"
      purpose="Shows candidate identity, experience, and evidence classification on the hiring board."
      guidance="Use the selected state for batch selection and priority for recruiter attention. Supply actions for review or movement and let the board own drag behavior. Use the drag source and overlay states only during sorting."
      access="The action menu exposes selection and priority controls. Provide a labeled move control alongside dragging. The drag overlay is hidden from assistive technology."
      code={`<CandidateCard\n  candidate={{ name: 'Theo Bennett', title: 'Product Designer', years: 7, priority: ${priority} }}\n  pool=${JSON.stringify(pool)}\n  selected={${selected}}\n/>`}>
      <div className="ds-props">
        <label><span id="card-classification">Classification</span><select aria-labelledby="card-classification" value={pool} onChange={event => setPool(event.target.value as Pool)}>{pools.map(item => <option key={item}>{item}</option>)}</select></label>
        <label><input type="checkbox" checked={selected} onChange={event => setSelected(event.target.checked)}/> Selected</label>
        <label><input type="checkbox" checked={priority} onChange={event => setPriority(event.target.checked)}/> Priority</label>
      </div>
      <div className="ds-example" aria-label="CandidateCard preview"><CandidateCard candidate={{ ...example, priority }} pool={pool} selected={selected}/></div>
    </ComponentDoc>

    <ComponentDoc name="StageBadge" source="src/board/components.tsx"
      purpose="Displays the stage assigned by the recruiter in the hiring pipeline."
      guidance="Choose a configured stage palette slot and use the stage’s label, including custom stage names. Use PoolLabel for evidence classification."
      access="The visible text carries the stage name. The colored dot is supplementary, and the badge is static."
      code={`<StageBadge stage={{ label: ${JSON.stringify(badgeLabel)}, color: ${stage.color} }} />`}>
      <div className="ds-props">
        <label><span id="badge-palette">Stage palette</span><select aria-labelledby="badge-palette" value={stageId} onChange={event => setStageId(event.target.value)}>{defaultPipeline.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <label>Custom stage label <input value={label} onChange={event => setLabel(event.target.value)} placeholder={stage.label} maxLength={40}/></label>
      </div>
      <div className="ds-example ds-badges" aria-label="StageBadge preview"><StageBadge stage={{ ...stage, label: badgeLabel }}/></div>
    </ComponentDoc>

    <ComponentDoc name="PoolLabel" source="src/ui.tsx"
      purpose="Names the candidate’s evidence classification with a dot and a text label."
      guidance="Use one of the four supported classifications. Keep the classification independent of stage, priority, and recruitment decisions."
      access="The label conveys classification in text and has no interactive state."
      code={`<PoolLabel pool=${JSON.stringify(labelPool)} />`}>
      <div className="ds-props"><label><span id="pool-variant">Pool variant</span><select aria-labelledby="pool-variant" value={labelPool} onChange={event => setLabelPool(event.target.value as Pool)}>{pools.map(item => <option key={item}>{item}</option>)}</select></label></div>
      <div className="ds-example ds-badges" aria-label="PoolLabel preview"><PoolLabel pool={labelPool}/></div>
    </ComponentDoc>

    <ComponentDoc name="Board controls" source="src/pipeline.tsx · src/board/components.tsx"
      purpose="MoveSelect offers the same destinations as the board, including Inbox, configured stages, and outcomes."
      guidance="Use the shared move control alongside drag-and-drop. Supply a job to populate destinations and handle the selected stage ID in onMove. Try selection, priority, and undo on the playground board."
      access="Give each move control a candidate-specific label. Use Tab to focus, arrow keys to navigate, Enter to choose, and Escape to close."
      code={`<MoveSelect\n  job={job}\n  name="Move Theo Bennett"\n  onMove={setStage}\n/>`}>
      {moveControl}
    </ComponentDoc>
  </div>;
}

function GapPreview({ label, gap, live = false }: { label: string; gap: number; live?: boolean }) {
  const style = live ? { '--board-control-gap': `${gap}px` } as CSSProperties : undefined;
  return <div className={`ds-example ds-gap-panel ${live ? 'ds-token-demo' : ''}`} style={style}>
    <h3>{label} <code>{gap}px</code></h3>
    <CandidateCard candidate={example} pool="Surprise" dragHandle={<span className="icon" aria-hidden="true"><GripVertical size={15}/></span>}/>
    <StageBadge stage={defaultPipeline[1]}/>
  </div>;
}

export function TokenPropagation({ original }: { original: number }) {
  const [gap, setGap] = useState<number>();
  const current = gap ?? original;
  return <>
    <h2>Token propagation</h2>
    <p>One control gap changes both CandidateCard’s title row and StageBadge’s dot-to-label spacing. StageBadge adds 2px to that shared value.</p>
    <div className="ds-token-controls"><label>Control gap <input type="range" min="2" max="24" value={current} onChange={event => setGap(Number(event.target.value))}/></label>
      <output>{current}px</output><button className="button" onClick={() => setGap(undefined)}><RotateCcw size={14}/> Reset gap</button>
    </div>
    <div className="ds-propagation-grid">
      <GapPreview label="Original" gap={original}/>
      <GapPreview label="Live preview" gap={current} live/>
    </div>
    <p className="ds-note">Set the custom property on the container you want to affect. Here, only the live preview receives the override.</p>
    <CopyCode code={`.board-preview {\n  --board-control-gap: ${current}px;\n}`} label="control gap override"/>
  </>;
}

const rawColor = '#f4f4f4';
const sampleDeclaration = `background-color: ${rawColor};`;
const initialCss = `.candidate-card {\n  ${sampleDeclaration}\n}`;

export function ValidationSandbox() {
  const [css, setCss] = useState(initialCss);
  const [results, setResults] = useState<ColorViolation[]>();
  const correctable = validateCss(css).find(({ index }) =>
    css.slice(index - 'background-color: '.length, index + rawColor.length + 1) === sampleDeclaration);
  const run = () => setResults(validateCss(css));
  const correct = () => {
    if (!correctable) return;
    const { index, value } = correctable;
    setCss(css.slice(0, index) + 'var(--board-card-surface)' + css.slice(index + value.length));
    setResults(undefined);
  };
  return <div className="ds-example ds-validator">
    <h3>Token validation sandbox</h3>
    <p>The sandbox checks the CSS below. The CLI checks configured repository files, including selected TSX attributes.</p>
    <label htmlFor="validation-css">Example CSS</label>
    <textarea id="validation-css" value={css} onChange={event => { setCss(event.target.value); setResults(undefined); }} spellCheck={false} rows={5}/>
    <div className="ds-props">
      <button className="button" onClick={run}>Run validation</button>
      <button className="button" onClick={correct} disabled={!correctable}>Use surface token</button>
      <button className="button" onClick={() => { setCss(initialCss); setResults(undefined); }}>Reset example</button>
    </div>
    <div role="status" aria-label="Validation results">
      {results && (results.length ? <>
        <strong>{results.length === 1 ? '1 hard-coded color' : `${results.length} hard-coded colors`}</strong>
        <ul>{results.map(({ index, line, value }) => <li key={index}>Line {line} · <code>{value}</code></li>)}</ul>
      </> : <strong>Passed. No hard-coded hexadecimal colors found.</strong>)}
    </div>
  </div>;
}
