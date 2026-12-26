import { motion, useReducedMotion, type Variants } from 'framer-motion';

type Way = 'mark' | 'deal' | 'tick' | 'turn' | 'write';
const EASE = [0.22, 1, 0.36, 1] as const;
const VIEW = { once: true, amount: 0.6 } as const;

/** One movement per section, so no two headings on the page arrive the same way. */
const MOVES: Record<Exclude<Way, 'mark' | 'write'>, Variants> = {
  // Cards dealt from a pile on the left.
  deal: { hidden: (i: number) => ({ x: `${-1.5 - i * 1.9}em`, y: '0.2em', rotate: -14, opacity: 0 }), show: (i: number) => ({ x: 0, y: 0, rotate: 0, opacity: 1, transition: { duration: 0.75, delay: i * 0.1, ease: EASE, opacity: { duration: 0.12, delay: i * 0.1 } } }) },
  // Words come out from behind the tick.
  tick: { hidden: (i: number) => ({ x: `${-0.8 - i * 0.25}em`, opacity: 0 }), show: (i: number) => ({ x: 0, opacity: 1, transition: { duration: 0.6, delay: 0.42 + i * 0.05, ease: EASE } }) },
  // Letters turn round like cards, not in order.
  turn: { hidden: { rotateY: 180, opacity: 0 }, show: (i: number) => { const d = ((i * 5) % 9) * 0.075; return { rotateY: 0, opacity: 1, transition: { duration: 0.7, delay: d, ease: EASE, opacity: { duration: 0.01, delay: d + 0.2 } } }; } },
};

export function Headline({ text, way }: { text: string; way: Way }) {
  if (useReducedMotion()) return <>{text}</>;
  if (way === 'mark') {
    return (
      <motion.span className="relative" initial="hidden" whileInView="show" viewport={VIEW}>
        <span className="sr-only">{text}</span>
        {text.split(' ').map((w, i) => (
          <span key={i} aria-hidden className="relative inline-block whitespace-pre">
            <motion.span className="absolute inset-x-[-0.07em] inset-y-[0.04em] bg-mark" variants={{ hidden: { scaleX: 0, originX: 0 }, show: { scaleX: [0, 1, 1, 0], originX: [0, 0, 1, 1], transition: { duration: 1.25, delay: i * 0.16, times: [0, 0.36, 0.5, 1], ease: 'easeInOut' } } }} />
            <motion.span className="relative inline-block" variants={{ hidden: { opacity: 0.16 }, show: { opacity: 1, transition: { duration: 0.2, delay: 0.24 + i * 0.16 } } }}>{w}</motion.span>{' '}
          </span>
        ))}
      </motion.span>
    );
  }
  if (way === 'write') {
    const n = text.length;
    return (
      <motion.span className="relative" initial="hidden" whileInView="show" viewport={VIEW}>
        <span className="sr-only">{text}</span>
        {text.split(' ').map((w, k, ws) => {
          const at = ws.slice(0, k).join(' ').length + (k ? 1 : 0);
          return <span key={k} aria-hidden className="inline-block whitespace-pre">{[...w, ' '].map((c, j) => { const d = (at + j) * 0.052 + k * 0.05; return <motion.span key={j} className="relative" variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.01, delay: d } } }}>{c}<motion.span className="absolute -right-[0.09em] top-[0.12em] h-[1em] w-[0.06em] bg-current" variants={{ hidden: { opacity: 0 }, show: { opacity: at + j >= n - 1 ? [0, 1, 1, 0, 0, 1, 1, 0] : [0, 1, 0], transition: { duration: at + j >= n - 1 ? 1.8 : 0.1, delay: d, ease: 'linear' } } }} /></motion.span>; })}</span>;
        })}
      </motion.span>
    );
  }
  const parts = way === 'turn' ? [...text] : text.split(' ');
  return (
    <motion.span className="[perspective:700px]" initial="hidden" whileInView="show" viewport={VIEW}>
      <span className="sr-only">{text}</span>
      {way === 'tick' && <svg aria-hidden viewBox="0 0 24 24" className="mr-[0.32em] inline-block h-[0.86em] w-[0.86em] -translate-y-[0.05em] rounded-full bg-mark align-middle"><motion.path d="M6.500 12.500l3.800 3.800 7.300-8" fill="none" stroke="currentColor" strokeWidth={2.200} strokeLinecap="round" strokeLinejoin="round" variants={{ hidden: { pathLength: 0 }, show: { pathLength: 1, transition: { duration: 0.42, ease: 'easeOut' } } }} /></svg>}
      {parts.map((w, i) => <span key={i} aria-hidden><motion.span custom={i} variants={MOVES[way]} className="inline-block will-change-transform">{w}</motion.span>{way !== 'turn' && ' '}</span>)}
    </motion.span>
  );
}
