import { useEffect, useMemo, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { readOwnerAndDue } from '../../../shared/actionItems.js';

/** Five sample pages. Lines that start with "+" are the to-dos; the rest are plain notes. */
const WEEK: [string, string[]][] = [
  ['Monday sync', ['The beta opens on 28 November', '+Priya will redesign sign-up by Friday', 'Pricing stays free until January', '+Arjun to fix slow uploads by tomorrow']],
  ['User calls', ['+Meera must book five calls by Thursday', 'Everyone asked for a phone app', '+Arjun to rename the workspace field', 'Nobody noticed the search button']],
  ['Design review', ['Onboarding drops to two steps', '+Priya will draw the empty states by Monday', '+Sana to check colours on dark', 'Dark theme ships after the beta']],
  ['Support inbox', ['+Dev will merge the inboxes by Friday', 'Most questions are about sharing', '+Meera to write the sharing guide', '+Dev should reply to old emails today']],
  ['Friday wrap-up', ['+Sana will post the notes by tonight', 'Uploads are twice as fast', '+Priya to plan next week by Monday', '+Arjun to test the beta by 28 November']],
];
const COLS = ['To do', 'In progress', 'Done'];
/** Which column each to-do is in after every step. */
const STEPS = [
  [0, 1, 0, 0, 1, 0, 1, 0, 2, 2, 0, 0],
  [0, 2, 1, 0, 2, 1, 1, 0, 2, 2, 0, 0],
  [1, 2, 2, 0, 2, 1, 2, 1, 2, 2, 0, 0],
  [2, 2, 2, 1, 2, 1, 2, 1, 2, 2, 0, 1],
];
const SAY = ['Take notes the way you do now.', 'Dogear marks the to-dos.', 'They land on one board.', 'Move them along as you go.'];

type Box = { x: number; y: number; w: number; h: number; r: number };
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;

/** Sizes for a wide stage and a phone. Everything is drawn once at this size and scaled to fit. */
const WIDE = { W: 1160, H: 560, page: { w: 222, h: 304, gap: 231, top: 84 }, line: { top: 74, h: 50, pad: 12 }, card: { w: 340, h: 62, gap: 8 }, x: (c: number) => 30 + c * 380, y: 52, per: 1 };
const TALL = { W: 360, H: 560, page: { w: 272, h: 318, gap: 0, top: 70 }, line: { top: 76, h: 54, pad: 12 }, card: { w: 169, h: 58, gap: 7 }, x: () => 7, y: 28, per: 2 };

/** Five pages of notes. The to-dos are marked, fly out, and move across one board as you scroll. */
export function WeekToBoard() {
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), still = useReducedMotion();
  const todos = useMemo(() => WEEK.flatMap(([, lines], p) => lines.map((t, l) => ({ p, l, t })).filter((x) => x.t[0] === '+').map((x) => ({ ...x, t: x.t.slice(1), ...readOwnerAndDue(x.t.slice(1)) }))), []);

  useEffect(() => {
    const sec = root.current, st = stage.current;
    if (!sec || !st) return;
    const all = <T extends HTMLElement>(q: string) => [...st.querySelectorAll<T>(q)];
    const pages = all('.wk-page'), cards = all('.wk-card'), marks = all('.wk-mark'), metas = all('.wk-meta'), heads = all('.wk-col'), nums = all('.wk-num'), words = [...sec.querySelectorAll<HTMLElement>('.wk-say')];
    let S = WIDE, k = 1, on = false, cur = 0, last = 0, raf = 0;
    /** Where a page is at this point of the scroll. A phone shows them one at a time, as a pile you go through. */
    const pageAt = (i: number, p: number): Box & { o: number; front: boolean } => {
      const m = i - 2, enter = still ? 1 : out(clamp(p / 0.1)), leave = ease(clamp((p - 0.42) / 0.16)), mid = S.W / 2 - S.page.w / 2;
      if (S === TALL) {
        const turn = clamp((p - 0.06) / 0.34) * 5, gone = i < 4 ? ease(clamp((turn - i - 0.62) / 0.38)) : 0, depth = Math.max(0, i - turn + 0.62);
        return { x: mid - gone * 380, y: S.page.top + (1 - enter) * 260 + leave * 520 - Math.min(depth, 4) * 9, w: S.page.w, h: S.page.h, r: -gone * 16 + Math.min(depth, 4) * (i % 2 ? 1.3 : -1.3), o: 1 - clamp((leave - 0.55) / 0.4), front: turn >= i - 0.38 && gone < 1 };
      }
      return { x: mix(mid, mid + m * S.page.gap, mix(0.25, 1, enter)), y: S.page.top + Math.abs(m) ** 1.7 * 9 + (1 - enter) * (150 + Math.abs(m) * 60) + leave * (S.H * 0.9 + Math.abs(m) * 40), w: S.page.w, h: S.page.h, r: m * 2.4 * enter + leave * m * 6, o: 1 - clamp((leave - 0.55) / 0.4), front: true };
    };
    /** Where a to-do sits while it is still a line on its page. */
    const lineAt = (i: number, p: number) => {
      const t = todos[i], early = Math.min(p, 0.42), P = pageAt(t.p, early), a = (P.r * Math.PI) / 180, ly = S.line.top + t.l * S.line.h + S.line.h / 2 - S.page.h / 2, w = S.page.w - S.line.pad * 2, h = S.line.h - 4;
      return { x: P.x + P.w / 2 - ly * Math.sin(a) - w / 2, y: P.y + P.h / 2 + ly * Math.cos(a) - h / 2, w, h, r: P.r, front: P.front };
    };
    const tops = STEPS.map(() => [0, 0, 0]);
    const slots = STEPS.map(() => [] as Box[]);
    const lay = () => {
      S = sec.clientWidth < 760 ? TALL : WIDE;
      STEPS.forEach((state, s) => {
        const count = [0, 1, 2].map((c) => state.filter((x) => x === c).length), n = [0, 0, 0], rowH = S.card.h + S.card.gap; let y = S.y;
        [0, 1, 2].forEach((c) => { tops[s][c] = y; if (S === TALL) y += Math.max(1, Math.ceil(count[c] / S.per)) * rowH + 32; });
        state.forEach((c, i) => { const q = n[c]++; slots[s][i] = { x: S.x(c) + (q % S.per) * (S.card.w + S.card.gap), y: tops[s][c] + Math.floor(q / S.per) * rowH, w: S.card.w, h: S.card.h, r: 0 }; });
      });
      const room = st.parentElement!; k = Math.min((room.clientWidth - (S === WIDE ? 64 : 24)) / S.W, (room.clientHeight - (S === WIDE ? 210 : 190)) / S.H, 1.28);
      st.style.width = `${S.W}px`; st.style.height = `${S.H}px`; st.style.transform = `translate(-50%,0) scale(${k})`;
      sec.dataset.size = S === WIDE ? 'wide' : 'tall';
      pages.forEach((e) => { e.style.width = `${S.page.w}px`; e.style.height = `${S.page.h}px`; e.style.setProperty('--lt', `${S.line.top}px`); e.style.setProperty('--lh', `${S.line.h}px`); });
      heads.forEach((e, c) => { e.style.left = `${S.x(c) + 4}px`; e.style.width = `${S === TALL ? S.W - 22 : S.card.w - 8}px`; });
    };
    const put = (p: number) => {
      const board = clamp((p - 0.45) / 0.1), step = clamp((p - 0.7) / 0.27) * (STEPS.length - 1), s = Math.min(STEPS.length - 2, Math.floor(step));
      pages.forEach((e, i) => { const P = pageAt(i, p); e.style.transform = `translate(${P.x}px,${P.y}px) rotate(${P.r}deg)`; e.style.opacity = String(P.o); e.style.zIndex = String(S === TALL ? 5 - i : 1); });
      const now = STEPS[0].map((_, i) => STEPS[step - s > (i % 3) * 0.12 + 0.44 ? s + 1 : s][i]);
      nums.forEach((e, c) => { const n = String(p < 0.6 ? 0 : now.filter((x) => x === c).length); if (e.textContent !== n) e.textContent = n; });
      cards.forEach((e, i) => {
        const L = lineAt(i, p), seen = S === TALL ? clamp((clamp((p - 0.06) / 0.34) * 5 - todos[i].p - 0.06 - todos[i].l * 0.07) / 0.2) : clamp((p - 0.13 - i * 0.016) / 0.05), f = clamp((p - 0.38 - i * 0.012 - (S === TALL ? 0.03 : 0)) / 0.16), t = ease(f), a = STEPS[s][i], b = STEPS[s + 1][i], hop = ease(clamp((step - s - (i % 3) * 0.12) / 0.72)), A = slots[s][i], B = slots[s + 1][i], jump = a !== b ? Math.sin(hop * Math.PI) : 0;
        const x = mix(L.x, mix(A.x, B.x, hop), t), y = mix(L.y, mix(A.y, B.y, hop) - jump * 26, t) - Math.sin(t * Math.PI) * 90, w = mix(L.w, S.card.w, t), h = mix(L.h, S.card.h, t), fold = Math.sin(clamp(f * 1.35) * Math.PI) * 74;
        e.style.opacity = L.front || f > 0.03 ? '1' : '0';
        e.style.transform = `translate(${x}px,${y}px) rotate(${mix(L.r, 0, t) + jump * 3}deg) perspective(700px) rotateX(${fold}deg) scale(${1 + jump * 0.05})`;
        e.style.width = `${w}px`; e.style.height = `${h}px`; e.style.zIndex = String(f > 0 && f < 1 ? 40 + i : jump > 0.02 ? 30 : 10);
        e.style.setProperty('--card', String(clamp((t - 0.4) / 0.4))); marks[i].style.transform = `scaleX(${f > 0 ? 1 : out(seen)})`; metas[i].style.opacity = String(clamp((t - 0.75) / 0.25));
        e.dataset.col = String(p < 0.6 ? 0 : now[i]);
      });
      heads.forEach((e, c) => { e.style.opacity = String(board); e.style.top = `${mix(tops[s][c], tops[s + 1][c], ease(clamp((step - s) / 0.85))) - (S === WIDE ? 38 : 27)}px`; });
      const at = p < 0.13 ? 0 : p < 0.4 ? 1 : p < 0.7 ? 2 : 3; words.forEach((e, i) => { e.classList.toggle('on', i === at); e.classList.toggle('was', i < at); });
    };
    const target = () => { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
    const go = (t: number) => { if (!on) return; const want = target(), dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; cur += (want - cur) * (1 - 0.0008 ** dt); if (Math.abs(want - cur) < 0.0004) cur = want; put(cur); raf = requestAnimationFrame(go); };
    const ro = new ResizeObserver(() => { lay(); put(still ? 1 : cur); });
    ro.observe(st.parentElement!); lay(); put(still ? 1 : 0);
    const io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting && !still; if (on && !was) { last = performance.now(); raf = requestAnimationFrame(go); } });
    io.observe(sec);
    return () => { on = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
  }, [todos, still]);

  return (
    <section ref={root} id="week" className={still ? 'wk still' : 'wk'} aria-label="Five pages of notes become one board">
      <div className="wk-pin">
        <h2 className="wk-says"><span className="sr-only">{SAY.join(' ')}</span>{SAY.map((s) => <span key={s} aria-hidden className="wk-say">{s.split(' ').map((w, i) => <span key={i}><i style={{ '--i': i } as React.CSSProperties}>{w}</i> </span>)}</span>)}</h2>
        <div ref={stage} className="wk-stage" aria-hidden>
          {COLS.map((c) => <p key={c} className="wk-col"><span>{c}</span><span className="wk-num">0</span></p>)}
          {WEEK.map(([title, lines]) => (
            <div key={title} className="wk-page"><b>{title}</b>{lines.map((l, i) => <p key={l} style={{ '--n': i } as React.CSSProperties}>{l[0] === '+' ? '' : l}</p>)}</div>
          ))}
          {todos.map((t) => (
            <div key={t.t} className="wk-card"><span className="wk-mark" /><span className="wk-in"><span className="wk-t">{t.t}</span><span className="wk-meta">{t.assignee || 'You'}{t.due && <>, {t.due}</>}</span></span></div>
          ))}
        </div>
        <p className="wk-note">Sample notes</p>
      </div>
    </section>
  );
}
