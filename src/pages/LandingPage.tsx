import { useEffect, useRef, useState } from 'react';
import { motion, MotionConfig, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { AskPages } from '../components/landing/AskPages';
import { FoldText } from '../components/landing/FoldText';
import { FoldPage } from '../components/landing/FoldPage';
import { Logo } from '../components/landing/Logo';
import { ServerWakeBanner } from '../components/ui/ServerWakeBanner';
import { EASE } from '../components/ui/variants';
import { cn } from '../lib/cn';

interface Props {
  onGetStarted: () => void;
  onLogin: () => void;
  /** Opens a private sample workspace; resolves to an error message, or nothing on success. */
  onTryDemo: () => Promise<string | void>;
}

const REPO = 'https://github.com/karthik1122-code/cognispace';

const VIEWS = [
  { key: 'page', tab: 'Write', text: 'Headings, to-dos, toggles and code, all from the “/” key.' },
  { key: 'tasks', tab: 'Pick the tasks', text: 'Dogear finds the action items. You tick the ones you want.' },
  { key: 'board', tab: 'Get them done', text: 'Drag tasks across the board. Each one opens the page it came from.' },
];

const DETAILS = [
  ['It only says Saved when it is', 'If you go offline, your edits wait and retry. If another tab changed the page, you choose which version to keep.'],
  ['Every version is kept', 'Dogear takes a snapshot as you write, up to 50 per page. Restore one and your current text goes into history too.'],
  ['You approve what AI writes', 'Copilot shows its draft first. Nothing touches your page until you insert it, and you can undo that.'],
  ['Share one page, not everything', 'Make a read-only link to a single page. Switch it off and the link stops working.'],
  ['Your data is yours to take', 'Export every page and task as one file, or delete your account and everything in it.'],
  ['Hands on the keyboard', 'Press ⌘K to search, / to add a block and ⌘J to ask. That’s most of it.'],
];

const FAQ = [
  ['Is Dogear free?', 'Yes, while it’s in beta. You don’t need a card.'],
  ['Does the AI make things up?', 'When you ask about your notes, it answers only from your pages and shows which ones. If it finds nothing, it says so.'],
  ['Which AI does it use?', 'Google Gemini, through our server. Finding your to-dos and searching your pages also work without it.'],
  ['Can two people edit a page at once?', 'Not yet. You can share a page for others to read. If you have it open in two tabs, Dogear warns you before anything is replaced.'],
];

export function LandingPage({ onGetStarted, onLogin, onTryDemo }: Props) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [view, setView] = useState(0);
  const [open, setOpen] = useState<number | null>(0);
  const shot = useRef<HTMLDivElement>(null), still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: shot, offset: ['start 1', 'start 0.35'] });
  const tilt = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [-26, 0]);
  const grow = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [0.92, 1]);
  const tryDemo = async () => {
    if (busy) return;
    setBusy(true); setProblem('');
    const p = await onTryDemo();
    if (p) { setProblem(p); setBusy(false); }
  };
  // The site is always yellow and white, whatever theme the app is set to.
  useEffect(() => {
    const root = document.documentElement, was = root.getAttribute('data-theme');
    root.setAttribute('data-theme', 'light');
    return () => { if (was) root.setAttribute('data-theme', was); };
  }, []);
  const demo = (cls: string) => <button onClick={tryDemo} disabled={busy} className={cn('btn !h-12 !rounded-xl !px-6 !text-[16px]', cls)}>{busy ? 'Opening the demo…' : 'Try the demo'}</button>;

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen overflow-x-clip bg-white text-fg">
      {busy && <ServerWakeBanner />}
      <header className="sticky top-0 z-40 bg-mark">
        <div className="fit mx-auto flex h-16 max-w-[1240px] items-center justify-between px-5 sm:px-8">
          <a href="/" aria-label="Dogear home"><Logo size={26} fold="#fff" /></a>
          <nav className="hidden items-center gap-8 text-[15px] md:flex" aria-label="Primary">
            <a href="#ask" className="hover:underline hover:underline-offset-4">Ask</a>
            <a href="#app" className="hover:underline hover:underline-offset-4">The app</a>
            <a href="#questions" className="hover:underline hover:underline-offset-4">Questions</a>
          </nav>
          <div className="flex items-center gap-1.5">
            <button onClick={onLogin} className="btn !h-10 !text-[15px] hover:bg-black/10">Log in</button>
            <button onClick={onGetStarted} className="btn-primary !h-10 !px-4 !text-[15px]">Sign up</button>
          </div>
        </div>
      </header>

      <main>
        <section className="bg-mark px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-20">
          <div className="fit mx-auto max-w-[1080px]">
            <div className="grid items-end gap-7 md:grid-cols-[1.25fr_1fr] md:gap-8">
              <h1 className="text-[60px] font-medium leading-[0.95] tracking-[-0.045em] sm:text-[92px]"><FoldText now text="Notes that" /><br /><FoldText now text="get done" delay={0.18} /></h1>
              <div>
                <p className="max-w-[26em] text-[18px] leading-relaxed">Fold a line in your notes and it becomes a task, with the person and the date already on it.</p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button onClick={onGetStarted} className="btn-primary !h-12 !rounded-xl !px-6 !text-[16px]">Start free <ArrowRight size={17} /></button>
                  {demo('border-[1.5px] border-black/80 hover:bg-black/10')}
                </div>
              </div>
            </div>
            {problem && <p role="alert" className="mt-5 rounded-xl bg-white px-4 py-3 text-[15px] text-danger">{problem}</p>}
            <motion.div className="mt-12 origin-top [perspective:1600px] sm:mt-16" initial={{ opacity: 0, y: 70 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.35, ease: EASE }}><FoldPage /></motion.div>
          </div>
        </section>

        <section id="ask" className="scroll-mt-16 px-5 py-24 sm:px-8 sm:py-36"><div className="fit mx-auto max-w-[1160px]"><AskPages /></div></section>

        <section id="app" className="scroll-mt-16 bg-[#161613] px-5 py-24 text-white sm:px-8 sm:py-32">
          <div className="fit mx-auto max-w-[1240px]">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2 className="text-[40px] font-medium leading-[1.03] tracking-[-0.035em] sm:text-[56px]"><FoldText text="One page, start to finish." /></h2>
              {demo('bg-mark !text-[#161613] hover:opacity-90')}
            </div>
            <div className="mt-10 grid gap-x-8 sm:grid-cols-3" role="tablist" aria-label="Parts of the app">
              {VIEWS.map((v, i) => (
                <button key={v.key} role="tab" aria-selected={view === i} onClick={() => setView(i)} className={cn('relative border-t-2 border-white/20 py-4 text-left transition-colors', view !== i && 'text-white/65 hover:text-white')}>
                  {view === i && <motion.span layoutId="tab" className="absolute inset-x-0 -top-0.5 h-0.5 bg-mark" transition={{ type: 'spring', stiffness: 260, damping: 28 }} />}
                  <span className="block font-display text-[21px] font-medium tracking-[-0.02em]">{v.tab}</span><span className="mt-1 block max-w-[24em] text-[15px] leading-relaxed text-white/70">{v.text}</span>
                </button>
              ))}
            </div>
            <motion.div ref={shot} style={{ rotateX: tilt, scale: grow, transformPerspective: 1600 }} className="relative mt-6 aspect-square origin-top overflow-hidden rounded-xl bg-white sm:aspect-[1440/900]">
              {VIEWS.map((v, i) => <img key={v.key} src={`/shots/${v.key}.webp`} width={2160} height={1350} loading="lazy" alt={`Dogear: ${v.text}`} aria-hidden={view !== i} className={cn('absolute inset-0 h-full w-full object-cover object-[55%_0] transition-opacity duration-300', view === i ? 'opacity-100' : 'opacity-0')} />)}
            </motion.div>
          </div>
        </section>

        <section className="px-5 py-24 sm:px-8 sm:py-32">
          <div className="fit mx-auto max-w-[1160px]">
            <h2 className="max-w-[12em] text-[40px] font-medium leading-[1.03] tracking-[-0.035em] sm:text-[56px]"><FoldText text="Made so you can trust it." /></h2>
            <dl className="mt-14 grid gap-x-12 gap-y-11 sm:grid-cols-2 lg:grid-cols-3">
              {DETAILS.map(([t, d], i) => <motion.div key={t} initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.6, delay: (i % 3) * 0.08, ease: EASE }}><dt className="font-display text-[21px] font-semibold tracking-[-0.02em]">{t}</dt><dd className="mt-2 text-[16px] leading-relaxed text-muted">{d}</dd></motion.div>)}
            </dl>
          </div>
        </section>

        <section id="questions" className="scroll-mt-16 border-t border-line px-5 py-24 sm:px-8 sm:py-32">
          <div className="fit mx-auto grid max-w-[1160px] gap-10 lg:grid-cols-[1fr_1.4fr]">
            <h2 className="text-[40px] font-medium leading-[1.03] tracking-[-0.035em] sm:text-[56px]"><FoldText text="Questions" /></h2>
            <div>
              {FAQ.map(([q, a], i) => (
                <div key={q} className="border-b border-line-strong first:border-t">
                  <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 py-5 text-left font-display text-[20px] font-medium tracking-[-0.015em]">{q}<Plus size={20} className={cn('flex-none transition-transform duration-300', open === i && 'rotate-45')} /></button>
                  <div className={cn('grid transition-[grid-template-rows] duration-300', open === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}><div className="overflow-hidden" inert={open !== i}><p className="max-w-[36em] pb-6 text-[16.5px] leading-relaxed text-muted">{a}</p></div></div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="overflow-hidden bg-mark px-5 pt-20 sm:px-8 sm:pt-28">
        <div className="fit mx-auto max-w-[1240px]">
          <div className="flex flex-wrap items-end justify-between gap-8">
            <p className="max-w-[11em] font-display text-[40px] font-medium leading-[1.03] tracking-[-0.035em] sm:text-[56px]"><FoldText text="Start with your next meeting." /></p>
            <button onClick={onGetStarted} className="btn-primary !h-12 !rounded-xl !px-6 !text-[16px]">Start free <ArrowRight size={17} /></button>
          </div>
          <div className="mt-16 flex flex-wrap justify-between gap-4 border-t border-black/25 py-6 text-[15px]">
            <span>Dogear, by Karthik Uppari. MIT licence.</span>
            <span className="flex gap-6"><a href={REPO} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">Code <ArrowUpRight size={14} /></a><button onClick={onLogin} className="hover:underline">Log in</button><a href="#questions" className="hover:underline">Questions</a></span>
          </div>
          <div className="mt-6 bigmark h-[22.5vw] whitespace-nowrap text-center font-display text-[27.5vw] font-medium leading-[0.85] tracking-[-0.05em]" aria-hidden><FoldText text="Dogear" by="letter" /></div>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
}
