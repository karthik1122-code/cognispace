/** A page with its corner folded down: the thing you came back for. */
export function Dogear({ size = 22, className, fold = 'rgb(var(--mark))' }: { size?: number; className?: string; fold?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M8 2h8.200v7.800a5 5 0 0 0 5 5H29V26a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Z" fill="currentColor" />
      <path d="M18.200 2.300 28.600 12.800H21.200a3 3 0 0 1-3-3Z" fill={fold} />
    </svg>
  );
}

export function Logo({ size = 24, fold }: { size?: number; fold?: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <Dogear size={size} fold={fold} />
      <span className="font-display font-semibold tracking-[-0.03em]" style={{ fontSize: size * 0.86 }}>Dogear</span>
    </span>
  );
}
