/** A still page with one folded line, for the sign-in screen. */
export function FoldedNote() {
  return (
    <div className="sheet" style={{ '--f': '44px', '--fold': '#161613' } as React.CSSProperties} data-theme="light">
      <div className="px-7 pb-7 pt-6 text-[17px] text-[#161613]">
        <p className="font-display text-[22px] font-semibold tracking-[-0.02em]">Monday sync</p>
        <p className="mt-4 border-t border-black/10 py-2.5">Pricing stays free until January</p>
        <p className="-mx-7 border-t border-black/10 bg-[#ffdf3d] px-7 py-2.5 font-medium">Priya will redesign sign-up by Friday</p>
        <p className="border-t border-black/10 py-2.5">The beta opens on 28 November</p>
      </div>
    </div>
  );
}
