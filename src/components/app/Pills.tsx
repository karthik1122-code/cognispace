import { Check } from 'lucide-react';
import { Popover, MenuItem } from '../ui/Popover';
import { cn } from '../../lib/cn';
import { PRIORITIES, STATUSES, type Priority, type Status } from '../../lib/types';
import { PRIORITY_STYLE } from '../../lib/taskStyles';

/** A small dial that fills as work moves along, so status never depends on colour alone. */
export function StatusIcon({ status, size = 13 }: { status: Status; size?: number }) {
  if (status === 'Done') return <svg width={size} height={size} viewBox="0 0 14 14" className="flex-none text-ok" aria-hidden><circle cx="7" cy="7" r="7" fill="currentColor" /><path d="m4.2 7.2 2 2 3.7-4.1" fill="none" stroke="rgb(var(--surface))" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  const part = status === 'In Progress' ? 0.5 : status === 'In Review' ? 0.78 : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" className="flex-none" aria-hidden>
      <circle cx="7" cy="7" r="6.1" fill={part ? 'rgb(var(--mark))' : 'none'} fillOpacity={0.35} stroke="rgb(var(--fg))" strokeOpacity={part ? 0.85 : 0.45} strokeWidth="1.4" strokeDasharray={part ? undefined : '2.2 1.6'} />
      {part > 0 && <circle cx="7" cy="7" r="2" fill="none" stroke="rgb(var(--fg))" strokeWidth="4" strokeDasharray={`${part * 12.566} 12.566`} transform="rotate(-90 7 7)" />}
    </svg>
  );
}

/** `compact` shows only the dial (used on board cards, where the column already names the status). */
export function StatusPill({ value, onChange, compact = false }: { value: Status; onChange: (s: Status) => void; compact?: boolean }) {
  return (
    <Popover trigger={({ toggle }) => (
      <button onClick={toggle} aria-label={`Status: ${value}. Change status`} className={cn('pill hover:bg-fg/[0.07]', compact && '!px-2')}><StatusIcon status={value} />{!compact && value}</button>
    )}>
      {(close) => STATUSES.map((st) => (
        <MenuItem key={st} active={st === value} onClick={() => { onChange(st); close(); }}>
          <StatusIcon status={st} />
          <span className="flex-1">{st}</span>
          {st === value && <Check size={13} />}
        </MenuItem>
      ))}
    </Popover>
  );
}

export function PriorityPill({ value, onChange }: { value: Priority; onChange: (p: Priority) => void }) {
  const p = PRIORITY_STYLE[value];
  return (
    <Popover trigger={({ toggle }) => (
      <button onClick={toggle} className="pill hover:bg-fg/[0.07]"><span className={cn('h-3 w-[3px] rounded-full', p.bar)} />{value}</button>
    )}>
      {(close) => PRIORITIES.map((pr) => (
        <MenuItem key={pr} active={pr === value} onClick={() => { onChange(pr); close(); }}>
          <span className={cn('h-3 w-[3px] rounded-full', PRIORITY_STYLE[pr].bar)} />
          <span className="flex-1">{pr}</span>
          {pr === value && <Check size={13} />}
        </MenuItem>
      ))}
    </Popover>
  );
}

export function Avatar({ name, size = 24 }: { name: string; size?: number }) {
  const initials = name.split(/\s+/).map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';
  return (
    <span
      className="grid flex-none place-items-center rounded-full bg-fg/10 font-semibold text-fg"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
