import { useEffect, useState } from 'react';
import { apiUrl } from '../../utils/api';

/**
 * Free hosting sleeps when nobody uses it, and the first request can then take most of a minute.
 * Asks the server if it is up and, only if that is slow, says what is happening.
 */
export function ServerWakeBanner() {
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    const slow = setTimeout(() => setWaking(true), 2000);
    (async () => {
      for (let i = 0; i < 30 && !ctrl.signal.aborted; i++) {
        const up = await fetch(apiUrl('/api/health'), { signal: ctrl.signal, cache: 'no-store' }).then((r) => r.ok, () => false);
        if (up) break;
        await new Promise((r) => setTimeout(r, 3000));
      }
      clearTimeout(slow);
      if (!ctrl.signal.aborted) setWaking(false);
    })();
    return () => { ctrl.abort(); clearTimeout(slow); };
  }, []);

  if (!waking) return null;
  return (
    // Centred by the outer box: the entrance animation moves the inner one, and would undo a centring transform.
    <div className="pointer-events-none fixed inset-x-4 bottom-6 z-[300] flex justify-center">
      <div role="status" aria-live="polite" className="flex animate-pop-in items-center gap-3 rounded-2xl bg-[#161613] px-5 py-3.5 text-[15px] text-white shadow-pop">
        <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-mark" />
        Waking the server. It sleeps when nobody’s using it, so this can take up to a minute.
      </div>
    </div>
  );
}
