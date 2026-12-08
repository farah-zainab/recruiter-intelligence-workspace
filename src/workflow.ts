import { stages } from './domain';
import type { InterviewPlan, Job, PipelineStage } from './domain';

export const defaultPlan: InterviewPlan = { capacity: 5, duration: 45, allocated: [], reserves: [] };
export const rounds = ['Interview 1', 'Interview 2'];
export const defaultPipeline: PipelineStage[] = stages.map((id, color) => ({ id, label: id, color }));
export const pipelineFor = (job: Job) => job.pipeline ?? defaultPipeline;
export const stageLabel = (job: Job, stage?: string) => pipelineFor(job).find(item => item.id === stage)?.label ?? stage ?? 'Inbox';
export type UpdateJob = (update: (current: Job) => Job) => void;

export function log(job: Job, label: string): Job {
  return { ...job, activity: [{ id: crypto.randomUUID(), label, at: new Date().toISOString() }, ...(job.activity ?? [])].slice(0, 100) };
}

export function moveCandidates(job: Job, ids: string[], stage?: string, before?: string): Job {
  const selected = new Set(ids);
  const moving = job.candidates.filter(candidate => selected.has(candidate.id)).map(candidate => ({ ...candidate, stage }));
  if (!moving.length) return job;
  const candidates = job.candidates.filter(candidate => !selected.has(candidate.id));
  const position = before ? candidates.findIndex(candidate => candidate.id === before && candidate.stage === stage) : -1;
  candidates.splice(position < 0 ? candidates.length : position, 0, ...moving);
  const interviews = Object.fromEntries(Object.entries(job.interviews ?? {}).map(([round, plan]) => [
    round, { ...plan, allocated: plan.allocated.filter(id => !selected.has(id) || stage === round) },
  ]));
  return log({ ...job, candidates, interviews }, `Moved ${moving.length} ${moving.length === 1 ? 'candidate' : 'candidates'} to ${stageLabel(job, stage)}`);
}
