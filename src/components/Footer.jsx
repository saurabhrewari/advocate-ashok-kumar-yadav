import React from 'react';
import { LAWYER } from '../data/legalData';

export default function Footer({ onQuickBook, showMobileBar = true }) {
  return (
    <>
      <footer className="bg-paper-soft border-t border-paper-line pb-28 md:pb-0">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10 text-[12.5px] text-ink-faint space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-paper-line">
            <div>
              <span className="text-[13.5px] font-semibold text-ink block">{LAWYER.name}</span>
              <span className="text-[12px] text-ink-muted">
                {LAWYER.barCouncil} · {LAWYER.barAssociation}
              </span>
            </div>
            <span className="sm:text-right">
              {LAWYER.chamber}, {LAWYER.block}, {LAWYER.court}, {LAWYER.state}
            </span>
          </div>
          <p className="leading-relaxed">
            As per Bar Council of India rules, advocates may not solicit work or advertise. This site is for information only.
          </p>
          <p>© {new Date().getFullYear()} {LAWYER.name}. Rewari, {LAWYER.state}.</p>
        </div>
      </footer>

      {/* Mobile bottom bar (hidden while BCI modal is open or #book is visible) */}
      {showMobileBar && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 backdrop-blur-xl backdrop-saturate-150 border-t border-black/5 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onQuickBook('chamber')}
              className="rounded-full bg-paper-soft text-ink py-3 text-[14px] font-medium active:scale-[0.98] transition"
            >
              Visit · Free
            </button>
            <button
              type="button"
              onClick={() => onQuickBook('phone')}
              className="rounded-full bg-ink text-white py-3 text-[14px] font-medium active:scale-[0.98] transition"
            >
              Call · ₹99
            </button>
          </div>
        </div>
      )}
    </>
  );
}
