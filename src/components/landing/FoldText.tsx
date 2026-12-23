import { motion, useReducedMotion } from 'framer-motion';

/** A heading whose words fold down into place, like a page corner. Screen readers get the plain sentence. */
export function FoldText({ text, now = false, by = 'word', delay = 0 }: { text: string; now?: boolean; by?: 'word' | 'letter'; delay?: number }) {
  const still = useReducedMotion();
  if (still) return <>{text}</>;
  const show = { rotateX: 0, opacity: 1 };
  const step = by === 'letter' ? 0.05 : 0.075;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="[perspective:900px]">
        {(by === 'letter' ? [...text] : text.split(' ')).map((w, i) => (
          <span key={i}>
            <motion.span
              className="inline-block origin-top will-change-transform" initial={{ rotateX: -96, opacity: 0 }}
              {...(now ? { animate: show } : { whileInView: show, viewport: { once: true, amount: 0.1 } })}
              transition={{ type: 'spring', stiffness: 120, damping: 13, delay: delay + i * step, opacity: { duration: 0.12, delay: delay + i * step } }}
            >{w}</motion.span>{by === 'word' && ' '}
          </span>
        ))}
      </span>
    </>
  );
}
