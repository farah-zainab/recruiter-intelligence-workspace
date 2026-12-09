import { useEffect, useRef, useState } from 'react';
import { FileText, Upload } from 'lucide-react';
import type { Application, Candidate, Evidence, Job } from './domain';
import { Dialog, Empty, Header } from './ui';
import { sampleCvs } from './fictionalCv';
import { log } from './workflow';
import type { UpdateJob } from './workflow';

const maxFileBytes = 12 * 1024 * 1024;

function readPdfBytes(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => reader.result instanceof ArrayBuffer ? resolve(reader.result) : reject(new Error('File data is unavailable.'));
    reader.onerror = () => reject(reader.error);
    reader.onabort = () => reject(new Error('File reading was interrupted.'));
    reader.readAsArrayBuffer(file);
  });
}

function hasPdfHeader(bytes: ArrayBuffer) {
  return new TextDecoder().decode(new Uint8Array(bytes, 0, Math.min(1024, bytes.byteLength))).includes('%PDF-');
}

function sameBytes(first: ArrayBuffer, second: ArrayBuffer) {
  if (first.byteLength !== second.byteLength) return false;
  const expected = new Uint8Array(second);
  return new Uint8Array(first).every((byte, index) => byte === expected[index]);
}

function failureMessage(error: unknown) {
  if (!(error instanceof Error)) return 'PDF processing failed. Retry or export the document as a new PDF.';
  if (error.name === 'PasswordException') return 'This PDF is password-protected. Upload an unlocked copy.';
  if (error.name === 'InvalidPDFException') return 'This PDF could not be read. Export it as a new PDF and upload again.';
  if (error.name === 'UnknownErrorException' || error instanceof TypeError || /worker|module|processing modes/i.test(error.message)) return 'The local PDF reader did not start or complete. Reload the page and retry in an up-to-date browser.';
  return error.message || 'PDF processing failed. Retry or export the document as a new PDF.';
}

function replaceApplication(job: Job, id: string, patch: Partial<Application>): Job {
  return { ...job, applications: job.applications?.map(item => item.id === id ? { ...item, ...patch } : item) };
}

async function hashFile(bytes: ArrayBuffer) {
  if (typeof crypto.subtle?.digest !== 'function') return undefined;
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

function candidateFromPdf(id: string, name: string, pages: { index: number; text: string }[], job: Job): Candidate {
  const lines = pages.flatMap(page => page.text.split('\n').map(line => ({ text: line.trim(), page: page.index })));
  const fictionalName = lines.map(line => /^Fictional candidate:\s*(.{1,80})$/i.exec(line.text)?.[1]).find(Boolean);
  const evidence: Record<string, Evidence> = {};
  let years = 0;
  if (fictionalName) {
    for (const criterion of job.criteria) {
      const line = lines.find(item => item.text.toLowerCase().startsWith(criterion.label.toLowerCase() + ':'));
      if (!line) continue;
      const excerpt = line.text.slice(criterion.label.length + 1).trim();
      if (!excerpt) continue;
      const statedYears = /^(\d{1,2})\s+years?\b/i.exec(excerpt);
      if (criterion.id === 'experience') {
        if (!statedYears) continue;
        years = Number(statedYears[1]);
      }
      evidence[criterion.id] = { state: 'Partially evidenced', source: 'Claimed', excerpt, years: statedYears ? Number(statedYears[1]) : undefined, reference: `PDF p. ${line.page}` };
    }
  }
  return { id, name: fictionalName || name.replace(/\.pdf$/i, ''), title: 'Application', years, evidence };
}

export async function processApplication(application: Application, update: UpdateJob, allowDuplicate = false) {
  const { id, file, name } = application;
  update(job => replaceApplication(job, id, { status: 'Processing', detail: 'Extracting PDF text…' }));
  try {
    if (!/\.pdf$/i.test(name) || !hasPdfHeader(file)) throw new Error('Choose a valid PDF file.');
    if (file.byteLength > maxFileBytes) throw new Error('PDF exceeds the 12 MB limit.');
    const hash = await hashFile(file);
    const { extractPdf } = await import('./pdf');
    const pages = await extractPdf(file);
    update(job => {
      if (!job.applications?.some(item => item.id === id)) return job;
      const duplicate = job.applications?.find(item => item.id !== id && !!item.candidateId && (hash && item.hash ? item.hash === hash : sameBytes(item.file, file)));
      if (!allowDuplicate && !application.candidateId && duplicate) return replaceApplication(job, id, { hash, status: 'Duplicate', duplicateOf: duplicate.id, detail: `Matches ${duplicate.name}` });
      const hasText = pages.length > 0;
      const candidateId = application.candidateId ?? 'pdf-' + id;
      const result = replaceApplication(job, id, { hash, extracted: pages, status: hasText ? 'Ready' : 'Needs review', candidateId,
        detail: hasText ? `Text extracted from ${pages.length} ${pages.length === 1 ? 'page' : 'pages'}` : 'No extractable text. Manual review or OCR required.' });
      if (result.candidates.some(candidate => candidate.id === candidateId)) return result;
      return log({ ...result, candidates: [...result.candidates, candidateFromPdf(candidateId, name, pages, job)] }, `Reviewed local application ${name}`);
    });
  } catch (error) {
    update(job => replaceApplication(job, id, { status: 'Failed', detail: failureMessage(error) }));
  }
}

export function PdfView({ application }: { application: Application }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => {
    let dispose: (() => void) | undefined;
    let active = true;
    async function render() {
      const { loadPdf } = await import('./pdf');
      const data = application.file.slice(0);
      if (!active) return;
      const task = loadPdf(data);
      dispose = () => { void task.destroy(); };
      const pdf = await task.promise;
      if (!active) return;
      setTotal(pdf.numPages);
      const sheet = await pdf.getPage(page);
      if (!active || !canvas.current) return;
      const viewport = sheet.getViewport({ scale: 1.15 });
      canvas.current.width = viewport.width;
      canvas.current.height = viewport.height;
      await sheet.render({ canvas: canvas.current, viewport }).promise;
    }
    render().catch(() => { if (active) setError('This PDF could not be displayed. You can save the original for local review.'); });
    return () => { active = false; dispose?.(); };
  }, [application.file, page]);
  return <div className="pdf-preview"><div className="actions">
    <button className="button" disabled={page <= 1} onClick={() => { setError(''); setPage(page - 1); }}>Previous</button>
    <span>{total ? `Page ${page} of ${total}` : 'Loading PDF…'}</span>
    <button className="button" disabled={!total || page >= total} onClick={() => { setError(''); setPage(page + 1); }}>Next</button>
    <button className="button" onClick={() => saveFile(new Blob([application.file], { type: 'application/pdf' }), application.name)}>Save original</button>
  </div>{error ? <p role="alert">{error}</p> : <canvas ref={canvas} aria-label={`PDF page ${page}`}/>}
    {!!application.extracted?.length && <details className="pdf-text"><summary>Extracted text</summary>{application.extracted.map(item => <section key={item.index}><h3>Page {item.index}</h3><p>{item.text}</p></section>)}</details>}
  </div>;
}

function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Applications({ job, update, open }: { job: Job; update: UpdateJob; open: (id: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<string>();
  const [over, setOver] = useState(false);
  const [removing, setRemoving] = useState<Application>();
  const running = useRef(new Set<string>());
  const applications = job.applications ?? [];
  const completed = applications.filter(item => item.status !== 'Queued' && item.status !== 'Processing').length;
  const successful = applications.filter(item => item.status === 'Ready').length;
  const failed = applications.filter(item => item.status === 'Failed' && item.file.byteLength > 0);
  async function run(item: Application, allowDuplicate = false) {
    if (running.current.has(item.id)) return;
    running.current.add(item.id);
    try { await processApplication(item, update, allowDuplicate); }
    finally { running.current.delete(item.id); }
  }
  function remove(item: Application) {
    update(current => {
      const candidateId = item.candidateId;
      return log({ ...current,
        applications: current.applications?.filter(entry => entry.id !== item.id),
        candidates: current.candidates.filter(candidate => candidate.id !== candidateId),
        activity: current.activity?.filter(entry => !entry.label.includes(item.name)
          && !current.candidates.some(candidate => candidate.id === candidateId && entry.label.includes(candidate.name))),
        interviews: Object.fromEntries(Object.entries(current.interviews ?? {}).map(([round, plan]) => [round, {
          ...plan, allocated: plan.allocated.filter(id => id !== candidateId), reserves: plan.reserves.filter(id => id !== candidateId),
        }])),
      }, 'Removed a local application');
    });
    if (view === item.id) setView(undefined);
    setRemoving(undefined);
  }
  async function add(files: File[]) {
    const queued: Application[] = await Promise.all(files.map(async file => {
      const id = crypto.randomUUID();
      if (file.size > maxFileBytes) return { id, name: file.name, file: new ArrayBuffer(0), status: 'Failed', detail: 'PDF exceeds the 12 MB limit. Choose a smaller file.' };
      try {
        return { id, name: file.name, file: await readPdfBytes(file), status: 'Queued' };
      } catch {
        return { id, name: file.name, file: new ArrayBuffer(0), status: 'Failed', detail: 'The file could not be read. Choose it again.' };
      }
    }));
    update(current => ({ ...current, applications: [...(current.applications ?? []), ...queued] }));
    for (const item of queued) if (item.status === 'Queued') await run(item);
  }
  const document = applications.find(item => item.id === view);
  return <><Header title="Applications" description="Extract CV text locally and review each application as it finishes." actions={<button className="button" onClick={() => void add(sampleCvs())}>Import fictional samples</button>}/>
    <div className={`panel workflow-panel upload-zone ${over ? 'drop-target' : ''}`} onDragOver={event => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={event => { event.preventDefault(); setOver(false); void add(Array.from(event.dataTransfer.files)); }}>
      <Upload size={19}/><div><h2>Drop PDF files here</h2><p>Up to 12 MB and 40 pages each. Files stay in this browser.</p></div>
      <input ref={input} hidden type="file" accept=".pdf,application/pdf" multiple aria-label="Upload PDFs" onChange={event => { void add(Array.from(event.target.files ?? [])); event.target.value = ''; }}/>
      <button className="button primary" onClick={() => input.current?.click()}>Choose PDFs</button>
    </div>
    <section className="overview-section"><div className="section-head"><div><h2>Processing queue</h2><p>PDF extraction is real. Assessment is limited to labeled fictional sample fields and manual review.</p></div>
      {!!applications.length && <span role="status" className="processing-counts"><span>{completed} / {applications.length} processed</span><strong>{successful} extracted</strong></span>}</div>
      {!!applications.length && <div className="processing-progress">
        <progress aria-label="PDF processing progress" value={completed} max={applications.length}/>
        <progress aria-label="Successful PDF extractions" value={successful} max={applications.length}/>
        {!!failed.length && <button className="button" onClick={() => void (async () => { for (const item of failed) await run(item); })()}>Retry failed</button>}
      </div>}
      <div className="panel workflow-panel">
        {!applications.length && <Empty title="No uploaded applications" detail="Choose a PDF or import the fictional samples to try the workflow."/>}
        {applications.map(item => <article className="workflow-row application-row" key={item.id}>
          <div className="file-name"><FileText size={16}/><div><strong>{item.name}</strong><p className={`processing-state status-${item.status.toLowerCase().replaceAll(' ', '-')}`}>{item.status}{item.detail && ` · ${item.detail}`}</p></div></div>
          <div className="actions">
            {item.file.byteLength > 0 && item.status !== 'Queued' && item.status !== 'Processing' && <button className="button" onClick={() => setView(item.id)}>Original PDF</button>}
            {item.candidateId && <button className="button" onClick={() => open(item.candidateId!)}>Review candidate</button>}
            {(item.status === 'Failed' && item.file.byteLength > 0 || item.status === 'Queued' && item.detail) && <button className="button" onClick={() => void run(item)}>Retry</button>}
            {item.status === 'Duplicate' && <button className="button" onClick={() => void run(item, true)}>Import anyway</button>}
            <button className="text-button" aria-label={`Remove ${item.name}`} onClick={() => setRemoving(item)}>Remove</button>
          </div>
        </article>)}
      </div>
    </section>
    {removing && <Dialog title="Remove this application?" onClose={() => setRemoving(undefined)}><div className="modal-content">
      <p>{removing.candidateId ? 'This removes the original PDF, extracted text and the linked candidate’s local record, including their recruitment decisions and interview allocations.' : 'This removes the original file and its processing record from this browser.'}</p>
      <div className="actions"><button className="button" onClick={() => setRemoving(undefined)}>Cancel</button><button className="button primary" onClick={() => remove(removing)}>Remove application</button></div>
    </div></Dialog>}
    {document && <Dialog title={document.name} onClose={() => setView(undefined)}><div className="modal-content"><PdfView application={document}/></div></Dialog>}
  </>;
}
