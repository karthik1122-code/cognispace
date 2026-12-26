import { useMemo } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { Dogear } from '../landing/Logo';
import { StatusIcon } from './Pills';
import { TEMPLATES, type DocTemplate } from '../../hooks/useWorkspace';
import type { OnboardingStep } from '../../hooks/useOnboarding';
import { cn } from '../../lib/cn';
import { plainText, timeAgo, type AuthUser, type Doc, type Task } from '../../lib/types';

interface Props {
  user: AuthUser | null;
  docs: Doc[];
  tasks: Task[];
  loading: boolean;
  onboarding: { done: OnboardingStep[]; dismissed: boolean; dismiss: () => void };
  onOpenDoc: (id: string) => void;
  onNewDoc: (t: DocTemplate) => void;
  onOpenTasks: () => void;
  onOpenCopilot: () => void;
  onUpdateTask: (id: string, patch: Partial<Task>) => void;
}

const STEPS: { key: OnboardingStep; title: string; hint: string }[] = [
  { key: 'page', title: 'Create a page', hint: 'New page, or a template' },
  { key: 'slash', title: 'Insert a block with “/”', hint: 'Type / on an empty line' },
  { key: 'copilot', title: 'Ask Copilot to write something', hint: 'Press ⌘J' },
  { key: 'task', title: 'Fold a line into a task', hint: 'Point at a line on a page and press Fold' },
  { key: 'palette', title: 'Open the command palette', hint: 'Press ⌘K' },
];

function greeting(): string {
  const h = new Date().getHours();
  return h < 5 ? 'Working late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

const ORDER = { 'In Progress': 0, 'In Review': 1, Backlog: 2, Done: 3 } as const;

export function HomeView({ user, docs, tasks, loading, onboarding, onOpenDoc, onNewDoc, onOpenTasks, onOpenCopilot, onUpdateTask }: Props) {
  const first = user?.name?.split(' ')[0] || 'there';
  const open = useMemo(() => tasks.filter((t) => t.status !== 'Done').sort((a, b) => ORDER[a.status] - ORDER[b.status]), [tasks]);
  const recent = useMemo(() => [...docs].sort((a, b) => new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime()).slice(0, 8), [docs]);
  const pageOf = useMemo(() => new Map(docs.map((d) => [d.id, d])), [docs]);
  const openOn = (id: string) => open.filter((t) => t.documentId === id).length;
  const completed = STEPS.filter((s) => onboarding.done.includes(s.key)).length;
  const next = STEPS.find((s) => !onboarding.done.includes(s.key));

  return (
    <div className="h-full overflow-y-auto">
      <div className="wide mx-auto max-w-[1480px] px-6 pb-28 pt-12 sm:px-10 xl:px-14 xl:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="lift text-[28px] font-semibold leading-[1] tracking-[-0.045em] xl:text-[38px]">{greeting()}, {first}.</h1>
          <button className="btn-primary !h-9 !px-4" onClick={() => onNewDoc(TEMPLATES[0])}><Plus size={15} /> New page</button>
        </div>

        <button onClick={onOpenCopilot} style={{ '--i': 1 } as React.CSSProperties} className="lift mt-6 flex h-[52px] w-full items-center gap-3 rounded-xl xl:mt-9 xl:h-[62px] xl:text-[17px] border border-line-strong px-4 text-left text-[15.5px] text-muted transition-colors hover:border-fg/40">
          <Search size={17} /> <span className="flex-1">Ask your notes anything, like “When is the beta launch?”</span> <span className="kbd">⌘J</span>
        </button>

        {!onboarding.dismissed && next && (
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-mark/25 px-4 py-2.5 text-[13.5px]" role="region" aria-label="Getting started">
            <span className="flex gap-1" aria-hidden>{STEPS.map((s) => <span key={s.key} className={cn('h-1.5 w-5 rounded-full', onboarding.done.includes(s.key) ? 'bg-fg' : 'bg-fg/15')} />)}</span>
            <span className="min-w-0 flex-1"><span className="font-medium">{next.title}.</span> <span className="text-muted">{next.hint}.</span></span>
            <span className="text-[12.5px] text-muted">{completed} of {STEPS.length}</span>
            <button onClick={onboarding.dismiss} aria-label="Dismiss checklist" className="grid h-6 w-6 place-items-center rounded-md text-muted hover:bg-fg/10 hover:text-fg"><X size={14} /></button>
          </div>
        )}

        <section aria-label="Recent pages" className="mt-11">
          <h2 className="mb-4 text-[19px] font-semibold tracking-[-0.02em] xl:mb-5 xl:text-[20px] xl:tracking-[-0.035em]">Pages</h2>
          {loading && <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-[230px]" />)}</div>}
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {!loading && recent.map((d, k) => {
              const n = openOn(d.id);
              return (
                <button key={d.id} onClick={() => onOpenDoc(d.id)} className="sheet lift group h-[230px] text-left hover:-translate-y-1 xl:h-[300px]" style={{ '--f': n ? '34px' : '0px', '--i': 2 + k } as React.CSSProperties}>
                  <span className="flex flex-col p-4 xl:p-6">
                    <span className="text-[20px] leading-none xl:text-[20px]">{d.icon || '📄'}</span>
                    <span className="mt-3 line-clamp-2 font-display text-[16px] font-semibold leading-snug tracking-[-0.015em] xl:mt-5 xl:text-[23px] xl:leading-[1.1] xl:tracking-[-0.03em]">{d.title || 'Untitled'}</span>
                    <span className="mt-2 line-clamp-4 text-[12.5px] leading-relaxed text-muted xl:mt-3 xl:text-[14px]">{plainText(d.content).slice(0, 170) || 'Empty page'}</span>
                    <span className="mt-auto flex items-center gap-1.5 pt-2 text-[12px] text-muted">{n > 0 && <span className="rounded bg-mark px-1.5 py-px font-medium text-[#161613]">{n} open</span>}{timeAgo(d.updatedAt) || 'Just created'}</span>
                  </span>
                </button>
              );
            })}
            {!loading && (
              <button onClick={() => onNewDoc(TEMPLATES[0])} className="grid h-[230px] place-items-center rounded-[10px] xl:h-[300px] border border-dashed border-line-strong text-[13.5px] text-muted transition-colors hover:border-fg/50 hover:text-fg"><span className="flex flex-col items-center gap-2"><Plus size={18} />{recent.length ? 'New page' : 'Create your first page'}</span></button>
            )}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
            Start from
            {TEMPLATES.slice(1).map((t) => <button key={t.label} onClick={() => onNewDoc(t)} className="rounded-full border border-line-strong px-3 py-1 text-fg transition-colors hover:bg-fg/[0.05]">{t.label}</button>)}
          </div>
        </section>

        <section aria-label="Open tasks" className="mt-12">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-[19px] font-semibold tracking-[-0.02em] xl:text-[20px] xl:tracking-[-0.035em]">To do</h2>
            <button onClick={onOpenTasks} className="text-[13px] font-medium underline decoration-fg/25 underline-offset-4 hover:decoration-fg">Open the board</button>
          </div>
          {loading && <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-11" />)}</div>}
          {!loading && open.length === 0 && <p className="border-t border-line py-6 text-[14px] text-muted">Nothing open. Fold a line on a page to add something here.</p>}
          <ul>
            {!loading && open.slice(0, 8).map((t, k) => {
              const page = t.documentId ? pageOf.get(t.documentId) : undefined;
              return (
                <li key={t.id} style={{ '--i': 4 + k } as React.CSSProperties} className="lift group flex min-h-[46px] items-center gap-3 border-t border-line text-[14.5px] xl:min-h-[60px] xl:text-[17px]">
                  <button aria-label={`Mark “${t.name}” done`} onClick={() => onUpdateTask(t.id, { status: 'Done', progress: 100 })} className="relative grid h-7 w-7 flex-none place-items-center rounded-full hover:bg-ok/15">
                    <span className="group-hover:opacity-0"><StatusIcon status={t.status} size={15} /></span><Check size={14} className="absolute text-ok opacity-0 group-hover:opacity-100" />
                  </button>
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                  {page && <button onClick={() => onOpenDoc(page.id)} className="hidden max-w-[220px] items-center gap-1.5 truncate text-[13px] text-muted hover:text-fg hover:underline sm:flex"><Dogear size={12} className="flex-none" /><span className="truncate">{page.title}</span></button>}
                  <span className="w-[92px] flex-none truncate text-right text-[13px] text-muted">{t.dueDate}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
