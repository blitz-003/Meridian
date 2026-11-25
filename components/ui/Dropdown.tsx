'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { cn } from '@/src/lib/utils';

export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  value?: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  className?: string;
  label?: string;
  ariaLabel?: string;
}

export function Dropdown({
  value,
  onChange,
  options,
  placeholder = 'Select',
  className,
  label,
  ariaLabel
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const listId = useId();
  const currentValue = value ?? '';
  const selected = options.find((option) => option.value === currentValue);

  function openList() {
    const index = options.findIndex((option) => option.value === currentValue);
    setActive(index >= 0 ? index : 0);
    setOpen(true);
  }

  function choose(next: string) {
    if (selectRef.current) {
      selectRef.current.value = next;
      selectRef.current.dispatchEvent(new Event('input', { bubbles: true }));
      selectRef.current.dispatchEvent(new Event('change', { bubbles: true }));
    }
    onChange(next);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (!options.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      if (!open) {
        openList();
        return;
      }
      setActive((current) => (current + step + options.length) % options.length);
    } else if (event.key === 'Home' && open) {
      event.preventDefault();
      setActive(0);
    } else if (event.key === 'End' && open) {
      event.preventDefault();
      setActive(options.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) choose(options[active]?.value ?? currentValue);
      else openList();
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <select
        ref={selectRef}
        value={currentValue}
        onChange={(event) => onChange(event.target.value)}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-label={ariaLabel ?? label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        className="input flex items-center justify-between gap-3 text-left"
        style={open ? { borderColor: 'var(--blue)', boxShadow: '0 0 0 2px var(--blue-l)' } : undefined}
      >
        <span className={cn('truncate', !selected && 'text-muted')}>{selected?.label ?? placeholder}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={cn('h-4 w-4 shrink-0 text-muted transition-transform duration-300', open && 'rotate-180')}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 max-h-64 overflow-y-auto rounded-[20px] border border-line bg-white p-1.5 shadow-card"
          style={{ animation: 'dialogPop .25s var(--ease) both' }}
        >
          {options.map((option, index) => (
            <button
              key={option.value}
              id={`${listId}-${index}`}
              type="button"
              role="option"
              aria-selected={option.value === currentValue}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(option.value)}
              className={cn(
                'block w-full rounded-option px-4 py-2.5 text-left text-sm transition-colors duration-200',
                index === active ? 'bg-[#f1f6fd]' : '',
                option.value === currentValue ? 'bg-blue-t font-semibold text-blue-d' : 'text-ink-soft'
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default Dropdown;
