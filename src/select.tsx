import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export function Select<T extends string>({ label, value, options, onChange, disabled }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; disabled?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const selected = options.findIndex(item => item.value === value);
  const rect = open ? button.current?.getBoundingClientRect() : undefined;
  const upwards = !!rect && window.innerHeight - rect.bottom < 225 && rect.top > 225;
  useEffect(() => {
    if (open) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, id, open]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (!(event.target instanceof Node) || !document.getElementById(id)?.contains(event.target)) setOpen(false);
    };
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', dismiss, true);
    return () => { window.removeEventListener('resize', dismiss); window.removeEventListener('scroll', dismiss, true); };
  }, [id, open]);
  function choose(index: number) {
    if (options[index]) onChange(options[index].value);
    setOpen(false);
  }
  return <div className="select-wrap" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button ref={button} className="button select-trigger" type="button" aria-label={label} role="combobox" aria-controls={id} aria-expanded={open}
      aria-haspopup="listbox" aria-activedescendant={open ? `${id}-${active}` : undefined} disabled={disabled || !options.length}
      onClick={() => { button.current?.focus(); setOpen(!open); setActive(Math.max(0, selected)); }}
      onKeyDown={event => {
        if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); return; }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          setActive(open ? Math.max(0, Math.min(options.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1))) : Math.max(0, selected));
          setOpen(true);
        }
        if (open && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); choose(active); }
        if (open && (event.key === 'Home' || event.key === 'End')) { event.preventDefault(); setActive(event.key === 'Home' ? 0 : options.length - 1); }
      }}>
      <span>{options[selected]?.label ?? label}</span><ChevronDown size={13}/>
    </button>
    {rect && createPortal(<div className="select-popup" style={{ position: 'fixed',
      left: Math.max(8, Math.min(rect.left, window.innerWidth - Math.min(290, Math.max(rect.width, 140)) - 8)), minWidth: rect.width,
      top: upwards ? undefined : rect.bottom + 4, bottom: upwards ? window.innerHeight - rect.top + 4 : undefined,
      maxHeight: Math.max(75, Math.min(245, upwards ? rect.top - 10 : window.innerHeight - rect.bottom - 10)) }}
      id={id} role="listbox" aria-label={label}>{options.map((item, index) =>
      <div key={item.value} id={`${id}-${index}`} role="option" aria-selected={value === item.value} className={index === active ? 'active' : undefined}
        onPointerMove={() => setActive(index)} onMouseDown={event => event.preventDefault()} onClick={() => { choose(index); button.current?.focus(); }}>
        {item.label}{value === item.value && <Check size={13}/>}
      </div>)}</div>, button.current?.closest('dialog') ?? document.body)}
  </div>;
}

export const optionsOf = <T extends string>(items: readonly T[]) => items.map(value => ({ value, label: value }));
