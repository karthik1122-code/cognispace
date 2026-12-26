import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import { readOwnerAndDue } from '../../../shared/actionItems.js';
import { cn } from '../../lib/cn';
import { Dogear } from './Logo';

const START = [
  'Priya will redesign the sign-up page by Friday',
  'Pricing stays free until January',
  'Arjun to fix slow photo uploads by tomorrow',
  'The beta opens on 28 November',
  'Meera must book five user calls by 14 January',
];

type Line = { id: number; text: string; folded: boolean; done: boolean };

/** A page of notes you can edit. Folding a line makes a task from it, reading the owner and date with the app's own code. */
export function FoldPage() {
  const [lines, setLines] = useState<Line[]>(() => START.map((text, id) => ({ id, text, folded: false, done: false })));
  const [touched, setTouched] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.35 });
  const still = useReducedMotion();
  const set = (id: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  // Two lines fold by themselves so the idea is clear before anyone touches it.
  useEffect(() => {
    if (!seen || touched) return;
    const t = [0, 2].map((id, i) => setTimeout(() => set(id, { folded: true }), still ? 0 : 900 + i * 1100));
    return () => t.forEach(clearTimeout);
  }, [seen, touched, still]);

  const cards = lines.filter((l) => l.folded && l.text.trim());
  return (
    <div ref={ref} className="grid items-start gap-5 text-left md:grid-cols-[1.25fr_1fr] md:gap-8">
      <div className="sheet" style={{ '--f': cards.length ? '64px' : '0px', '--fold': '#161613' } as React.CSSProperties}>
        <div className="pb-6 pt-7 sm:pb-8">
          <p className="px-6 font-display text-[21px] font-semibold tracking-[-0.02em] sm:px-10 sm:text-[24px]">Monday sync</p>
          <p className="px-6 pb-4 pt-1 text-[14px] text-muted sm:px-10">Edit any line, or fold it to make a task</p>
          {lines.map((l) => (
            <div key={l.id} className="group relative flex items-center border-t border-black/[0.09]">
              <span className={cn('absolute inset-0 origin-left bg-mark transition-transform duration-500 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none', l.folded ? 'scale-x-100' : 'scale-x-0')} aria-hidden />
              <textarea
                rows={1} value={l.text} aria-label={`Line ${l.id + 1}`} maxLength={90}
                onChange={(e) => { setTouched(true); set(l.id, { text: e.target.value.replace(/\n/g, ' ') }); }}
                className={cn('relative min-w-0 flex-1 resize-none bg-transparent py-3 pl-6 text-[15px] leading-snug outline-none [field-sizing:content] sm:py-[14px] sm:pl-10 sm:text-[16.5px]', l.done && 'text-fg/50 line-through')}
              />
              <button
                onClick={() => { setTouched(true); set(l.id, { folded: !l.folded, done: false }); }} aria-pressed={l.folded}
                className={cn('relative mr-3 flex h-9 flex-none items-center gap-1.5 rounded-lg px-2.5 text-[13.5px] font-medium transition-colors sm:mr-6', l.folded ? 'hover:bg-black/10' : 'text-muted hover:bg-mark hover:text-fg')}
              >
                <Dogear size={15} fold={l.folded ? '#fff' : undefined} />{l.folded ? 'Folded' : 'Fold'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="md:pt-3" aria-live="polite">
        <p className="mb-3 flex justify-between text-[15px] font-medium"><span>To do</span><span>{cards.filter((c) => !c.done).length}</span></p>
        <ul className="space-y-2.5">
          <AnimatePresence initial={false} mode="popLayout">
            {cards.map((l) => {
              const { assignee, due } = readOwnerAndDue(l.text);
              return (
                <motion.li
                  key={l.id} layout={!still} initial={still ? false : { opacity: 0, x: -220, rotate: -5, scale: 0.92 }} animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }} exit={{ opacity: 0, x: -80, scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 210, damping: 25 }}
                  className="flex items-start gap-3 rounded-xl bg-white p-4 shadow-[0_0_0_1px_rgb(0_0_0/.12),0_10px_24px_-12px_rgb(0_0_0/.25)]"
                >
                  <button onClick={() => { setTouched(true); set(l.id, { done: !l.done }); }} aria-label={l.done ? 'Mark not done' : 'Mark done'} aria-pressed={l.done} className={cn('mt-0.5 grid h-[22px] w-[22px] flex-none place-items-center rounded-full border-[1.5px] transition-colors', l.done ? 'border-ok bg-ok text-white' : 'border-fg/40 hover:border-fg')}>{l.done && <Check size={13} strokeWidth={3} />}</button>
                  <span className="min-w-0">
                    <span className={cn('block text-[16px] font-medium leading-snug', l.done && 'text-muted line-through')}>{l.text}</span>
                    <span className="mt-2 flex flex-wrap gap-1.5 text-[13px]">
                      <span className="rounded-md bg-fg/[0.07] px-2 py-0.5">{assignee || 'You'}</span>
                      <span className="rounded-md bg-fg/[0.07] px-2 py-0.5">{due || 'No date'}</span>
                    </span>
                  </span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        {cards.length === 0 && <p className="rounded-xl border-[1.5px] border-dashed border-black/30 p-6 text-[15px]">Fold a line and its task lands here.</p>}
      </div>
    </div>
  );
}
