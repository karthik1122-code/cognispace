import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { Check, FileJson, Link2, RefreshCw, Search, WifiOff } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Dogear } from './Logo';

const SPRING = { type: 'spring', stiffness: 230, damping: 26 } as const;

/** Runs `step` every few seconds while the tile is on screen, until someone touches it. */
function useLoop(ms: number, step: () => void) {
  const ref = useRef<HTMLDivElement>(null), seen = useInView(ref, { amount: 0.5 }), still = useReducedMotion(), [mine, setMine] = useState(false), fn = useRef(step);
  useEffect(() => { fn.current = step; });
  useEffect(() => { if (!seen || mine || still) return; const t = setInterval(() => fn.current(), ms); return () => clearInterval(t); }, [seen, mine, still, ms]);
  return { ref, touch: () => setMine(true) };
}

function Tile({ title, text, className, children, box }: { title: string; text: string; className?: string; children: ReactNode; box: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={box} className={cn('flex min-w-0 flex-col overflow-hidden rounded-2xl', className)}>
      <div className="grid min-h-[250px] flex-1 place-items-center px-6 pt-8">{children}</div>
      <div className="px-6 pb-6 pt-7 sm:px-7 sm:pb-7"><h3 className="text-[17px] font-medium tracking-[-0.015em]">{title}</h3><p className="mt-1 max-w-[34em] text-[15px] leading-relaxed opacity-70">{text}</p></div>
    </div>
  );
}

function Offline() {
  const [on, setOn] = useState(true), [queue, setQueue] = useState(0), [sent, setSent] = useState(3);
  const flip = () => { if (!on) { setSent(0); setQueue(0); } setOn(!on); };
  const { ref, touch } = useLoop(1100, () => { if (!on && queue >= 4) flip(); else if (on && sent >= 3 && queue === 0) setOn(false); });
  useEffect(() => { if (on || queue >= 4) return; const t = setTimeout(() => setQueue((q) => q + 1), 520); return () => clearTimeout(t); }, [on, queue]);
  useEffect(() => { if (!on || sent >= 3) return; const t = setTimeout(() => setSent((s) => s + 1), 420); return () => clearTimeout(t); }, [on, sent]);
  const label = !on ? 'Offline, retrying' : sent < 3 ? 'Saving' : 'Saved';
  return (
    <Tile box={ref} className="bg-mark lg:col-span-7" title="It only says Saved when it is" text="If you go offline, your edits wait and retry. If another tab changed the page, you choose which version to keep.">
      <div className="flex w-full max-w-[520px] items-center gap-3 sm:gap-5">
        <div className="min-w-0 flex-1 rounded-xl bg-white p-4 shadow-[0_18px_34px_-22px_rgb(0_0_0/.5)] sm:p-5">
          <p className="flex items-center justify-between gap-3 text-[15px] font-medium">Monday sync <span role="status" className="flex items-center gap-1.5 whitespace-nowrap text-[14px] font-normal text-muted">{!on ? <WifiOff size={14} /> : sent < 3 ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}{label}</span></p>
          {[92, 70, 84, 46].map((w, i) => <span key={i} className="mt-3 block h-2 overflow-hidden rounded-full bg-fg/[0.07]" style={{ width: `${w}%` }}><motion.span className="block h-full rounded-full bg-fg/80" animate={{ scaleX: on || i < queue ? 1 : 0 }} style={{ originX: 0 }} transition={{ duration: 0.45 }} /></span>)}
        </div>
        <div className="relative h-[3px] w-[17%] flex-none rounded-full bg-black/15" aria-hidden>
          <motion.span className="absolute inset-0 rounded-full bg-fg" animate={{ scaleX: on ? 1 : 0 }} style={{ originX: 0 }} transition={{ duration: 0.35 }} />
          <AnimatePresence>{!on && Array.from({ length: queue }, (_, i) => <motion.span key={i} className="absolute left-0 h-3.5 w-3.5 rounded-[4px] bg-fg" initial={{ x: -10, y: -6, opacity: 0 }} animate={{ x: 2, y: -6 - i * 19, opacity: 1 }} exit={{ x: 84, y: -6, opacity: 0, transition: { duration: 0.5, delay: i * 0.12 } }} transition={SPRING} />)}</AnimatePresence>
        </div>
        <button onClick={() => { touch(); flip(); }} aria-pressed={on} className="flex flex-none flex-col items-center gap-2 text-[14px] font-medium"><span className={cn('flex h-8 w-14 items-center rounded-full p-1 transition-colors', on ? 'justify-end bg-fg' : 'justify-start bg-black/25')}><motion.span layout transition={SPRING} className="h-6 w-6 rounded-full bg-white" /></span>Wi-Fi</button>
      </div>
    </Tile>
  );
}

const PAST = [['Mon, 4:10 pm', 'The beta opens in October'], ['Tue, 11:32 am', 'The beta opens in November'], ['Tue, 5:05 pm', 'The beta opens on 21 November'], ['Wed, 9:48 am', 'The beta opens on 28 November'], ['Now', 'The beta opens on 28 November, a week later than planned']];
function Versions() {
  const [at, setAt] = useState(4), dir = useRef(-1);
  const { ref, touch } = useLoop(1000, () => setAt((a) => { if (a === 0) dir.current = 1; if (a === 4) dir.current = -1; return a + dir.current; }));
  return (
    <Tile box={ref} className="bg-[#f3f3ef] lg:col-span-5" title="Every version is kept" text="Dogear takes a snapshot as you write, up to 50 per page. Restore one and your current text goes into history too.">
      <div className="w-full max-w-[300px]">
        <div className="relative h-[158px] [perspective:900px]">
          {PAST.map(([when, line], i) => { const d = at - i; return <motion.div key={when} initial={false} animate={{ y: d > 0 ? -d * 13 : d * -150, scale: d > 0 ? 1 - d * 0.055 : 1, opacity: d < 0 ? 0 : d > 3 ? 0 : 1, rotateX: d < 0 ? -35 : 0 }} transition={SPRING} className="absolute inset-x-0 bottom-0 h-[112px] rounded-xl bg-white p-4 shadow-[0_0_0_1px_rgb(0_0_0/.08),0_14px_26px_-18px_rgb(0_0_0/.45)]" style={{ zIndex: i }}><p className="text-[14px] text-muted">{when}</p><p className="mt-1.5 text-[15px] font-medium leading-snug">{line}</p></motion.div>; })}
        </div>
        <input type="range" min={0} max={4} value={at} onChange={(e) => { touch(); setAt(+e.target.value); }} aria-label="Go back in time" aria-valuetext={PAST[at][0]} className="mt-6 block w-full accent-[#161613]" />
      </div>
    </Tile>
  );
}

function Draft() {
  const [step, setStep] = useState(0);
  const { ref, touch } = useLoop(1900, () => setStep((s) => (s + 1) % 3));
  return (
    <Tile box={ref} className="bg-[#f3f3ef] lg:col-span-5" title="You approve what AI writes" text="Copilot shows its draft first. Nothing touches your page until you insert it, and you can undo that.">
      <div className="w-full max-w-[330px] rounded-xl bg-white p-5 text-[15px] leading-snug shadow-[0_0_0_1px_rgb(0_0_0/.08),0_14px_26px_-18px_rgb(0_0_0/.45)]">
        <p>Four of five people got stuck on the workspace name.</p>
        <motion.div initial={false} animate={{ x: step === 1 ? 0 : step === 0 ? 14 : 0, rotate: step === 0 ? 1.6 : 0 }} transition={SPRING} className={cn('my-3 rounded-lg border-[1.5px] p-2.5 transition-colors duration-300', step === 0 ? 'border-dashed border-fg/45 bg-mark/40' : step === 1 ? 'border-transparent bg-mark' : 'border-transparent bg-transparent !p-0')}>Next step: rename the field and test it again.</motion.div>
        <div className="flex gap-2 text-[14px] font-medium">
          {step === 0 ? <><button onClick={() => { touch(); setStep(1); }} className="rounded-lg bg-fg px-3 py-1.5 text-white">Insert</button><button onClick={touch} className="rounded-lg px-3 py-1.5 shadow-[inset_0_0_0_1px_rgb(0_0_0/.16)]">Discard</button></> : <button onClick={() => { touch(); setStep(0); }} className="rounded-lg px-3 py-1.5 shadow-[inset_0_0_0_1px_rgb(0_0_0/.16)]">Undo</button>}
        </div>
      </div>
    </Tile>
  );
}

function Share() {
  const [on, setOn] = useState(true);
  const { ref, touch } = useLoop(2300, () => setOn((v) => !v));
  return (
    <Tile box={ref} className="bg-[#161613] text-white lg:col-span-7" title="Share one page, not everything" text="Make a read-only link to a single page. Switch it off and the link stops working.">
      <div className="flex w-full max-w-[560px] items-center justify-between gap-4 sm:gap-8">
        <div className="flex items-end gap-1.5 sm:gap-2" aria-hidden>
          {['User calls', 'Monday sync', 'Pay review'].map((t, i) => <motion.div key={t} initial={false} animate={{ y: i === 1 && on ? -20 : 0, opacity: i === 1 ? 1 : 0.32 }} transition={SPRING} className={cn('h-[112px] w-[66px] rounded-lg p-2 text-[#161613] sm:h-[132px] sm:w-[92px]', i === 1 ? 'bg-mark' : 'bg-white')}><p className="text-[14px] font-medium leading-tight">{t}</p>{[100, 74, 88].map((w) => <span key={w} className="mt-2 block h-1.5 rounded-full bg-black/15" style={{ width: `${w}%` }} />)}</motion.div>)}
        </div>
        <button onClick={() => { touch(); setOn(!on); }} aria-pressed={on} aria-label="Read-only link" className={cn('flex h-9 w-16 flex-none items-center rounded-full p-1 transition-colors', on ? 'justify-end bg-mark' : 'justify-start bg-white/25')}><motion.span layout transition={SPRING} className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#161613]"><Link2 size={14} /></motion.span></button>
        <div className="hidden h-[150px] w-[150px] flex-none overflow-hidden rounded-xl bg-white text-[#161613] sm:block" aria-live="polite">
          <p className="border-b border-black/10 px-3 py-2 text-[14px] text-muted">A visitor</p>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={String(on)} initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} transition={{ duration: 0.3 }} className="p-3">{on ? <><p className="text-[15px] font-medium">Monday sync</p>{[96, 70, 84].map((w) => <span key={w} className="mt-2.5 block h-1.5 rounded-full bg-black/12" style={{ width: `${w}%` }} />)}</> : <p className="text-[15px] font-medium leading-snug">This link doesn’t work any more.</p>}</motion.div>
          </AnimatePresence>
        </div>
      </div>
    </Tile>
  );
}

function Export() {
  const [out, setOut] = useState(false);
  const { ref, touch } = useLoop(2100, () => setOut((v) => !v));
  return (
    <Tile box={ref} className="bg-[#f3f3ef] lg:col-span-5" title="Your data is yours to take" text="Export every page and task as one file, or delete your account and everything in it.">
      <button onClick={() => { touch(); setOut(!out); }} aria-pressed={out} aria-label="Gather every page into one file" className="relative h-[190px] w-full max-w-[320px]">
        {Array.from({ length: 15 }, (_, i) => { const c = (i % 5) - 2, r = Math.floor(i / 5) - 1; return <motion.span key={i} initial={false} animate={out ? { x: 0, y: 0, rotate: 0, scale: 0.7, opacity: 0 } : { x: c * 62, y: r * 64, rotate: ((i * 7) % 5) - 2, scale: 1, opacity: 1 }} transition={{ ...SPRING, delay: (out ? Math.abs(c) + Math.abs(r) : 3 - Math.abs(c)) * 0.045 }} className={cn('absolute left-1/2 top-1/2 -ml-[22px] -mt-[27px] block h-[54px] w-[44px] rounded-md p-2 shadow-[0_0_0_1px_rgb(0_0_0/.1),0_8px_14px_-10px_rgb(0_0_0/.5)]', i % 4 === 1 ? 'bg-mark' : 'bg-white')}>{[90, 60, 80].map((w) => <i key={w} className="mb-1.5 block h-1 rounded-full bg-black/20" style={{ width: `${w}%` }} />)}</motion.span>; })}
        <motion.span initial={false} animate={{ scale: out ? 1 : 0.5, opacity: out ? 1 : 0 }} transition={{ ...SPRING, delay: out ? 0.2 : 0 }} className="absolute left-1/2 top-1/2 flex h-14 -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 whitespace-nowrap rounded-xl bg-fg px-5 text-[15px] font-medium text-white"><FileJson size={18} />dogear-export.json</motion.span>
      </button>
    </Tile>
  );
}

const KEYS = [['⌘K', 'Search'], ['/', 'Add a block'], ['⌘J', 'Ask your pages']];
function Keys() {
  const [at, setAt] = useState(0);
  const { ref, touch } = useLoop(1700, () => setAt((a) => (a + 1) % 3));
  return (
    <Tile box={ref} className="bg-mark lg:col-span-7" title="Hands on the keyboard" text="Press ⌘K to search, / to add a block and ⌘J to ask. That’s most of it.">
      <div className="flex w-full max-w-[540px] flex-col items-center gap-7 sm:flex-row sm:justify-between">
        <div className="flex gap-3">
          {KEYS.map(([k, t], i) => <button key={k} onClick={() => { touch(); setAt(i); }} aria-label={t} aria-pressed={at === i} className="h-[74px] w-[74px] rounded-2xl bg-[#d9bb16] pb-[7px]"><motion.span initial={false} animate={{ y: at === i ? 5 : 0 }} transition={{ type: 'spring', stiffness: 700, damping: 24 }} className={cn('grid h-full place-items-center rounded-2xl text-[19px] font-medium transition-colors', at === i ? 'bg-fg text-white' : 'bg-white')}>{k}</motion.span></button>)}
        </div>
        <div className="relative h-[136px] w-[236px] flex-none">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={at} initial={{ opacity: 0, y: 16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.22 }} className="absolute inset-0 rounded-xl bg-white p-3 text-[15px] shadow-[0_18px_34px_-22px_rgb(0_0_0/.55)]">
              {at === 0 && <><p className="flex items-center gap-2 border-b border-line px-1.5 pb-2.5 text-muted"><Search size={15} />beta</p><p className="mt-2 rounded-lg bg-mark px-2 py-1.5 font-medium">Monday sync</p><p className="px-2 py-1.5">Friday wrap-up</p></>}
              {at === 1 && ['Heading', 'To-do', 'Code'].map((t, i) => <p key={t} className={cn('rounded-lg px-2 py-1.5', i === 1 && 'bg-mark font-medium')}>{t}</p>)}
              {at === 2 && <><p className="ml-auto w-max rounded-lg bg-fg px-2.5 py-1.5 text-white">When is the beta?</p><p className="mt-2.5 px-1.5 font-medium leading-snug">28 November.</p><p className="mt-1 flex items-center gap-1.5 px-1.5 text-[14px] text-muted"><Dogear size={13} />Monday sync</p></>}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </Tile>
  );
}

/** Six promises you can try. Each one plays by itself until you touch it. */
export function TrustTiles() {
  return <div className="mt-10 grid gap-3 sm:mt-12 lg:grid-cols-12"><Offline /><Versions /><Draft /><Share /><Keys /><Export /></div>;
}
