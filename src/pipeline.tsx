import { useRef, useState } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCenter, pointerWithin, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import type { CollisionDetection, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronDown, ChevronUp, Ellipsis, GripVertical, Plus, Star, Undo2 } from 'lucide-react';
import { classify, outcomes } from './domain';
import type { Candidate, Job, PipelineStage } from './domain';
import { Dialog, Header, PoolLabel } from './ui';
import { Select } from './select';
import { log, moveCandidates, pipelineFor, stageLabel } from './workflow';
import type { UpdateJob } from './workflow';

const collision: CollisionDetection = args => {
  const pointer = pointerWithin(args);
  if (!pointer.length) return args.pointerCoordinates ? [] : closestCenter(args);
  return pointer.sort((a, b) => Number(String(a.id).startsWith('stage:')) - Number(String(b.id).startsWith('stage:')));
};

export function MoveSelect({ job, name, onMove }: { job: Job; name: string; onMove: (stage?: string) => void }) {
  return <Select label={name} value="" options={[
    { value: '', label: 'Move to…' }, { value: 'inbox', label: 'Inbox' },
    ...pipelineFor(job).map(stage => ({ value: stage.id, label: stage.label })),
    ...outcomes.map(value => ({ value, label: value })),
  ]} onChange={value => { if (value) onMove(value === 'inbox' ? undefined : value); }}/>;
}

function Card({ candidate, job, open, selected, toggle, move, prioritize }: {
  candidate: Candidate; job: Job; open: () => void; selected: boolean; toggle: () => void; move: (stage?: string) => void; prioritize: () => void;
}) {
  const sortable = useSortable({ id: candidate.id, data: { stage: candidate.stage }, transition: { duration: 280, easing: 'ease-out' } });
  return <article ref={sortable.setNodeRef} className={`pipeline-card ${selected ? 'marked' : ''}`}
    style={{ transform: CSS.Transform.toString(sortable.transform), transition: sortable.transition, opacity: sortable.isDragging ? .35 : 1 }}>
    <div className="card-title"><button className="icon drag-handle" ref={sortable.setActivatorNodeRef} {...sortable.attributes} {...sortable.listeners} aria-label={`Drag ${candidate.name}`}><GripVertical size={15}/></button>
      <button className="candidate-name" onClick={open}><strong>{candidate.name}</strong></button>
      {candidate.priority && <Star size={13} className="card-priority" aria-label="Priority candidate" role="img"/>}
      <details className="card-menu" onKeyDown={event => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.stopPropagation();
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}>
        <summary className="icon" aria-label={`Actions for ${candidate.name}`}><Ellipsis size={16}/></summary>
        <div className="card-menu-items">
          <button className="button" onClick={open}>Review candidate</button>
          <button className="button" aria-pressed={!!candidate.priority} onClick={prioritize}>{candidate.priority ? 'Remove priority' : 'Prioritize'}</button>
          <label><input type="checkbox" checked={selected} onChange={toggle} aria-label={`Select ${candidate.name}`}/> Select candidate</label>
          <MoveSelect job={job} name={`Move ${candidate.name}`} onMove={move}/>
        </div>
      </details></div>
    <p>{candidate.title}{candidate.years ? ` · ${candidate.years} years` : ''}</p>
    <PoolLabel pool={classify(candidate, job.criteria)}/>
  </article>;
}

function Column({ stage, count, children, collapse }: { stage: PipelineStage; count: number; children: React.ReactNode; collapse: () => void }) {
  const drop = useDroppable({ id: 'stage:' + stage.id, data: { stage: stage.id } });
  return <section ref={drop.setNodeRef} aria-label={stage.label} className={`pipeline-column stage-${stage.color} ${drop.isOver ? 'drop-target' : ''} ${stage.collapsed ? 'column-collapsed' : ''}`}>
    <header><span className="stage-dot"/><h2>{stage.label}</h2><span>{count}</span><button className="icon" aria-label={(stage.collapsed ? 'Expand ' : 'Collapse ') + stage.label} onClick={collapse}>{stage.collapsed ? <ChevronDown size={14}/> : <ChevronUp size={14}/>}</button></header>
    {!stage.collapsed && <div className="column-cards">{children}</div>}
  </section>;
}

export function Pipeline({ job, update, open }: { job: Job; update: UpdateJob; open: (id: string) => void }) {
  const columns = pipelineFor(job);
  const hired = job.candidates.filter(candidate => candidate.stage === 'Hired').length;
  const [picked, setPicked] = useState<string[]>([]);
  const [dragged, setDragged] = useState<string>();
  const [undo, setUndo] = useState<Job>();
  const [message, setMessage] = useState('');
  const [manage, setManage] = useState(false);
  const [label, setLabel] = useState('');
  const [outcome, setOutcome] = useState<string>('On hold');
  const board = useRef<HTMLDivElement>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  function mutate(change: (job: Job) => Job, feedback: string) {
    setUndo(job);
    update(change);
    setMessage(feedback);
  }
  function move(ids: string[], stage?: string, before?: string) {
    mutate(current => moveCandidates(current, ids, stage, before), `Moved to ${stageLabel(job, stage)}.`);
    setPicked([]);
  }
  function end(event: DragEndEvent) {
    setDragged(undefined);
    if (!event.over || event.active.id === event.over.id) return;
    const target = String(event.over.id);
    const stage = event.over.data.current?.stage as string | undefined;
    if (!stage) return;
    const id = String(event.active.id);
    const destination = job.candidates.filter(candidate => candidate.stage === stage);
    const sourceIndex = destination.findIndex(candidate => candidate.id === id);
    const targetIndex = destination.findIndex(candidate => candidate.id === target);
    const before = targetIndex < 0 ? undefined : sourceIndex >= 0 && sourceIndex < targetIndex ? destination[targetIndex + 1]?.id : target;
    move([id], stage, before);
  }
  function editStage(next: PipelineStage[]) {
    mutate(current => log({ ...current, pipeline: next }, 'Updated pipeline stages'), 'Stages updated.');
  }
  function reorder(index: number, offset: number) {
    const next = [...columns];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    editStage(next);
  }
  const draggedCandidate = job.candidates.find(candidate => candidate.id === dragged);
  function card(candidate: Candidate) {
    return <Card key={candidate.id} candidate={candidate} job={job} open={() => open(candidate.id)} selected={picked.includes(candidate.id)}
      toggle={() => setPicked(picked.includes(candidate.id) ? picked.filter(id => id !== candidate.id) : [...picked, candidate.id])}
      move={stage => move([candidate.id], stage)}
      prioritize={() => mutate(current => ({ ...current, candidates: current.candidates.map(item => item.id === candidate.id ? { ...item, priority: !item.priority } : item) }), 'Priority updated.')}/>;
  }
  return <><Header title="Hiring Pipeline" description="Move candidates through recruiter-managed stages." actions={<>
    <div className="board-target"><span>{hired} / {job.positions} hired</span><progress aria-label="Pipeline hiring target" value={Math.min(hired, job.positions)} max={job.positions}/></div>
    <button className="button" disabled={!undo} onClick={() => { if (undo) update(current => {
      const previous = new Map(undo.candidates.map(item => [item.id, item]));
      const ordered = new Map(current.candidates.map(item => [item.id, item]));
      const restored = undo.candidates.flatMap(item => {
        const latest = ordered.get(item.id);
        return latest ? [{ ...latest, stage: item.stage, priority: item.priority }] : [];
      });
      return log({ ...current, pipeline: undo.pipeline, interviews: undo.interviews,
        candidates: [...restored, ...current.candidates.filter(item => !previous.has(item.id))] }, 'Undid last pipeline change');
    }); setUndo(undefined); setPicked([]); setMessage('Last board change undone.'); }}><Undo2 size={15}/> Undo</button>
    <button className="button" onClick={() => setManage(true)}>Manage stages</button>
  </>}/>
    <div className="pipeline-toolbar">
      <Select label="Jump to stage" value="" options={[{ value: '', label: 'Jump to stage' }, ...columns.map(stage => ({ value: stage.id, label: stage.label }))]}
        onChange={value => { const index = columns.findIndex(stage => stage.id === value); const section = board.current?.children[index] as HTMLElement | undefined; section?.scrollIntoView({ block: 'nearest', inline: 'start' }); }}/>
      {!!picked.length && <><span>{picked.length} selected</span><MoveSelect job={job} name="Move selected candidates" onMove={stage => move(picked, stage)}/><button className="button" onClick={() => setPicked([])}>Clear</button></>}
      <span className="muted" role="status">{message}</span>
    </div>
    <DndContext sensors={sensors} collisionDetection={collision} onDragStart={event => setDragged(String(event.active.id))} onDragCancel={() => setDragged(undefined)} onDragEnd={end}>
      <div className="pipeline-board" ref={board} aria-label="Recruitment board" tabIndex={0}>
        {columns.map(stage => {
          const candidates = job.candidates.filter(candidate => candidate.stage === stage.id);
          return <Column key={stage.id} stage={stage} count={candidates.length} collapse={() => editStage(columns.map(item => item.id === stage.id ? { ...item, collapsed: !item.collapsed } : item))}>
            <SortableContext items={candidates.map(candidate => candidate.id)} strategy={verticalListSortingStrategy}>
              {candidates.length ? candidates.map(card) : <p className="column-empty">No candidates</p>}
            </SortableContext>
          </Column>;
        })}
      </div>
      <DragOverlay dropAnimation={null}>{draggedCandidate && <div className="pipeline-card drag-overlay"><strong>{draggedCandidate.name}</strong><p>{draggedCandidate.title}</p></div>}</DragOverlay>
    </DndContext>
    <details className="outcomes"><summary>Other outcomes</summary><Select label="Recruitment outcome" value={outcome} options={outcomes.map(value => ({ value, label: value }))} onChange={setOutcome}/>
      {job.candidates.filter(candidate => candidate.stage === outcome).map(candidate => <div key={candidate.id} className="workflow-row">
        <button className="text-button" onClick={() => open(candidate.id)}>{candidate.name}</button><MoveSelect job={job} name={`Move ${candidate.name}`} onMove={stage => move([candidate.id], stage)}/>
      </div>)}
      {!job.candidates.some(candidate => candidate.stage === outcome) && <p className="muted">No candidates in this outcome.</p>}
    </details>
    {manage && <Dialog title="Manage stages" onClose={() => setManage(false)}><div className="modal-content">
      {columns.map((stage, index) => <div className="workflow-row stage-setting" key={stage.id}>
        <input aria-label={`Stage name: ${stage.label}`} defaultValue={stage.label} onBlur={event => {
          const next = event.target.value.trim();
          if (next && next !== stage.label) editStage(columns.map(item => item.id === stage.id ? { ...item, label: next } : item));
          else event.target.value = stage.label;
        }} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }}/>
        <button className="icon" disabled={!index} aria-label={`Move ${stage.label} earlier`} onClick={() => reorder(index, -1)}><ChevronUp size={15}/></button>
        <button className="icon" disabled={index === columns.length - 1} aria-label={`Move ${stage.label} later`} onClick={() => reorder(index, 1)}><ChevronDown size={15}/></button>
        <button className="button" disabled={!stage.id.startsWith('custom-')} onClick={() => mutate(current => {
          const ids = current.candidates.filter(candidate => candidate.stage === stage.id).map(candidate => candidate.id);
          return { ...moveCandidates(current, ids), pipeline: columns.filter(item => item.id !== stage.id) };
        }, 'Stage removed. Its candidates returned to the inbox.')}>Remove</button>
      </div>)}
      <p className="muted">Custom stages can be removed. Their candidates return to the inbox.</p>
      <form className="workflow-row" onSubmit={event => { event.preventDefault(); if (!label.trim()) return; editStage([...columns, { id: 'custom-' + crypto.randomUUID(), label: label.trim(), color: 0 }]); setLabel(''); }}>
        <input aria-label="New stage name" value={label} maxLength={45} onChange={event => setLabel(event.target.value)}/><button className="button" disabled={!label.trim()}><Plus size={14}/> Add stage</button>
      </form>
    </div></Dialog>}
  </>;
}
