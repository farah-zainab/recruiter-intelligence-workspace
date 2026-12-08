export const priorities = ['Essential', 'Negotiable', 'Bonus', 'Optional'] as const;
export type Priority = typeof priorities[number];
export const pools = ['Qualified', 'Surprise', 'Needs clarification', 'Low alignment'] as const;
export type Pool = typeof pools[number];
export const states = ['Met', 'Partially evidenced', 'Unknown', 'Not met'] as const;
export type EvidenceState = typeof states[number];
export type Criterion = { id: string; label: string; priority: Priority; minYears?: number };
export type Evidence = { state: EvidenceState; excerpt: string; source: 'Claimed' | 'Documented'; equivalent?: string };
export const stages = ['Shortlisted', 'Screening', 'Interview 1', 'Interview 2', 'Final evaluation', 'Offer', 'Hired'] as const;
export type Stage = typeof stages[number];
export type Candidate = { id: string; name: string; title: string; years: number; evidence: Record<string, Evidence>; stage?: Stage };
export type Job = { id: string; title: string; team: string; location: string; positions: number; criteria: Criterion[]; candidates: Candidate[] };
export type Workspace = { jobs: Job[] };

export const sampleCriteria: Criterion[] = [
  { id: 'experience', label: 'Product design experience', priority: 'Negotiable', minYears: 4 },
  { id: 'figma', label: 'Figma', priority: 'Essential' },
  { id: 'saas', label: 'B2B SaaS', priority: 'Negotiable' },
  { id: 'systems', label: 'Design systems', priority: 'Essential' },
  { id: 'react', label: 'React', priority: 'Bonus' },
  { id: 'german', label: 'German B2', priority: 'Optional' },
];

export function evidenceFor(candidate: Candidate, criterion: Criterion): Evidence {
  const unknown: Evidence = { state: 'Unknown', excerpt: 'The available CV evidence does not establish this criterion.', source: 'Documented' };
  const entry = candidate.evidence[criterion.id];
  if (!entry) return unknown;
  if (criterion.id === 'experience' && criterion.minYears !== undefined) {
    return { ...entry, state: candidate.years >= criterion.minYears ? 'Met' : 'Not met' };
  }
  return entry;
}

export function classify(candidate: Candidate, criteria: Criterion[]): Pool {
  if (!criteria.some(item => item.priority === 'Essential' || item.priority === 'Negotiable')) return 'Needs clarification';
  const essential = criteria.filter(item => item.priority === 'Essential').map(item => evidenceFor(candidate, item));
  const negotiable = criteria.filter(item => item.priority === 'Negotiable').map(item => evidenceFor(candidate, item));
  if (essential.some(item => item.state === 'Not met')) return 'Low alignment';
  if (essential.some(item => item.state !== 'Met' || item.source !== 'Documented')) return 'Needs clarification';
  const gaps = negotiable.filter(item => item.state !== 'Met');
  if (gaps.length === 0) return 'Qualified';
  if (gaps.every(item => item.source === 'Documented' && item.equivalent)) return 'Surprise';
  if (gaps.some(item => item.state === 'Not met' && !item.equivalent)) return 'Low alignment';
  return 'Needs clarification';
}

export const poolDetails: Record<Pool, string> = {
  Qualified: 'Available evidence meets the essential and negotiable requirements.',
  Surprise: 'Essential requirements are evidenced. Documented transferable strengths address negotiable gaps.',
  'Needs clarification': 'Available evidence leaves a relevant requirement uncertain. A recruiter can follow up.',
  'Low alignment': 'The current evidence shows a gap against this role’s requirements. The recruitment decision stays with the recruiter.',
};

export function poolCounts(job: Job, criteria = job.criteria) {
  const counts: Record<Pool, number> = { Qualified: 0, Surprise: 0, 'Needs clarification': 0, 'Low alignment': 0 };
  for (const candidate of job.candidates) counts[classify(candidate, criteria)]++;
  return counts;
}

const first = ['Maya','Theo','Amara','Nina','Jonas','Iris','Leo','Zara','Noah','Ari','Sofia','Elio','Ada','Luca','Nora','Rhea','Eli','Mina','Sasha','Kai'];
const last = ['Chen','Bennett','Okafor','Patel','Weber','Sato','Moreno','Rahman','Kim','Rossi','Singh','Park','Reed','Silva','Haddad','Lin','Ibrahim','Khan'];
const roles = ['Senior Product Designer','Product Designer','UX Designer','Design Lead','Interaction Designer'];
const initialGroups: Pool[] = [];
for (const [pool, count] of [['Qualified',108], ['Surprise',42], ['Needs clarification',76], ['Low alignment',124]] as const) {
  for (let index = 0; index < count; index++) initialGroups.push(pool);
}

function sampleCandidate(index: number): Candidate {
  const group = initialGroups[(index * 127) % 350];
  const years = 4 + (index * 5 + 2) % 9;
  const entry = (state: EvidenceState, excerpt: string, extra?: string): Evidence =>
    ({ state, excerpt, source: 'Documented', equivalent: extra });
  return {
    id: 'spd-' + index,
    name: first[index % first.length] + ' ' + last[(Math.floor(index / first.length) + index % first.length) % last.length],
    title: roles[index % roles.length],
    years,
    stage: index === 90 ? 'Hired' : index < 19 && index % 2 === 0 ? stages[index % 5] : undefined,
    evidence: {
      experience: entry('Met', `Held product design responsibilities for ${years} years across two teams.`),
      figma: group === 'Low alignment' ? entry('Not met', 'The synthetic CV explicitly states no Figma use.')
        : entry('Met', 'Used Figma for interactive prototyping and engineering handoff.'),
      saas: group === 'Surprise' ? entry('Partially evidenced', 'Designed a configurable internal operations platform.', 'Built comparable multi-role workflows and permissions for an internal platform.')
        : entry('Met', 'Designed onboarding and administration for a B2B SaaS product.'),
      systems: group === 'Needs clarification' ? entry('Unknown', 'The CV does not establish design system experience.')
        : entry('Met', 'Documented reusable components and supported adoption across product teams.'),
      react: index % 3 === 0 ? entry('Met', 'Built a documented prototype with React components.')
        : entry('Unknown', 'No React work is described.'),
      german: index % 6 === 0 ? { state: 'Met', excerpt: 'CV self-reports German B2.', source: 'Claimed' }
        : entry('Unknown', 'No German proficiency level is recorded.'),
    },
  };
}

export function seedWorkspace(): Workspace {
  return { jobs: [
    { id: 'senior-product-designer', title: 'Senior Product Designer', team: 'Product Design', location: 'Remote · Europe', positions: 3, criteria: sampleCriteria.map(item => ({ ...item })), candidates: Array.from({ length: 350 }, (_, index) => sampleCandidate(index)) },
    { id: 'content-designer', title: 'Content Designer', team: 'Product Design', location: 'Remote', positions: 1, criteria: [{ id: 'content', label: 'Product content design', priority: 'Essential' }], candidates: [] },
  ] };
}
