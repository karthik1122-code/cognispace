import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Search } from 'lucide-react';
import { bestLine, MIN_COVERAGE, searchChunks } from '../../../shared/search.js';
import { FoldText } from './FoldText';
import { cn } from '../../lib/cn';

const PAGES = [
  { documentId: 'a', title: 'Monday sync', heading: 'Decisions', text: 'The beta opens on 28 November, a week later than planned\nPricing stays free until January\nSupport moves to one shared inbox' },
  { documentId: 'b', title: 'User calls', heading: 'What we heard', text: 'Four of five people got stuck on the workspace name field\nEveryone asked for a phone app\nNobody noticed the search button' },
  { documentId: 'c', title: 'Design review', heading: 'Agreed', text: 'Onboarding drops from five steps to two\nPriya owns the new empty states\nDark theme ships after the beta' },
];
const TRY = ['When does the beta open?', 'Who owns the empty states?', 'What do people want on the phone?', 'What did we pay for the office?'];

/** The app's own search running over three sample pages. It points at the line it found, or says there is nothing. */
export function AskPages() {
  const [q, setQ] = useState(TRY[0]);
  const still = useReducedMotion();
  const hit = useMemo(() => {
    const { results, coverage } = searchChunks(PAGES, q, 3);
    if (!results.length || coverage < MIN_COVERAGE) return null;
    return { id: results[0].documentId, title: results[0].title, line: bestLine(results[0].text, q).line };
  }, [q]);
  return (
    <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
      <div>
        <h2 className="text-[40px] font-medium leading-[1.03] tracking-[-0.035em] sm:text-[56px]"><FoldText text="Ask what you decided." /></h2>
        <p className="mt-5 max-w-[30em] text-[18px] leading-relaxed text-muted">Dogear looks through every page and shows you the line. If it isn’t there, it tells you so.</p>
        <label className="mt-8 flex h-14 items-center gap-3 rounded-xl border-[1.5px] border-fg px-4 focus-within:ring-4 focus-within:ring-mark">
          <Search size={19} /><input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Ask the sample pages" maxLength={120} className="min-w-0 flex-1 bg-transparent text-[17px] outline-none" />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">{TRY.map((t) => <button key={t} onClick={() => setQ(t)} aria-pressed={q === t} className={cn('rounded-full border px-3.5 py-1.5 text-[14px] transition-colors', q === t ? 'border-fg bg-fg text-white' : 'border-line-strong hover:bg-fg/[0.05]')}>{t}</button>)}</div>
        <p role="status" className="mt-7 min-h-[60px] text-[18px] leading-snug">{hit ? <><span className="font-medium">{hit.line}.</span><br /><span className="text-[15px] text-muted">From {hit.title}</span></> : q.trim() ? <span className="font-medium">Nothing in your pages about that.</span> : null}</p>
      </div>
      <div className="relative mx-auto h-[440px] w-full max-w-[560px] sm:h-[500px]">
        {PAGES.map((p, i) => {
          const on = hit?.id === p.documentId, rest = PAGES.filter((x) => x.documentId !== hit?.id).indexOf(p);
          const spot = !hit ? { x: `${(i - 1) * 27}%`, y: i * 16, rotate: (i - 1) * 6, scale: 0.86, zIndex: i } : on ? { x: '0%', y: 0, rotate: 0, scale: 1, zIndex: 9 } : { x: rest ? '24%' : '-24%', y: 34, rotate: rest ? 8 : -8, scale: 0.84, zIndex: rest };
          return (
            <motion.div key={p.documentId} initial={false} animate={spot} transition={still ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 22 }} className="absolute inset-x-[12%] top-4">
              <div className="sheet h-[380px] sm:h-[430px]" style={{ '--f': on ? '58px' : '0px' } as React.CSSProperties}>
                <div className="px-6 py-7 sm:px-8 sm:py-9">
                  <p className="font-display text-[24px] font-semibold tracking-[-0.02em]">{p.title}</p>
                  <p className="mt-5 text-[14px] font-medium text-muted">{p.heading}</p>
                  {p.text.split('\n').map((l) => <p key={l} className="mt-3 text-[16px] leading-relaxed sm:text-[17px]"><span className={cn('box-decoration-clone rounded-[3px] bg-[linear-gradient(rgb(var(--mark)),rgb(var(--mark)))] bg-no-repeat py-0.5 transition-[background-size] duration-500', on && hit?.line === l ? 'bg-[length:100%_100%]' : 'bg-[length:0%_100%]')}>{l}</span></p>)}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
