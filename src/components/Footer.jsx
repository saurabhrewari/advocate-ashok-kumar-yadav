import React from 'react';
import { FolderLock, Shield } from 'lucide-react';
import { useLang } from '../context/LangContext';

export default function Footer({ onQuickBook, showMobileBar = true }) {
  const { t } = useLang();

  return (
    <>
      <footer className="bg-paper-soft border-t border-paper-line pb-28 md:pb-0">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10 text-[12.5px] text-ink-faint space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-paper-line">
            <div>
              <span className="text-[13.5px] font-semibold text-ink block">{t.footer.name}</span>
              <span className="text-[12px] text-ink-muted">
                {t.footer.barCouncil} · {t.footer.barAssociation}
              </span>
            </div>
            <span className="sm:text-right">{t.footer.address}</span>
          </div>

          <p className="leading-relaxed">{t.footer.bciNote}</p>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p>
              {t.footer.rightsPrefix} {new Date().getFullYear()} {t.footer.name}. {t.footer.locationLine}.
            </p>
            <div className="flex items-center gap-5 text-[12.5px]">
              <a
                href="#portal"
                className="inline-flex items-center gap-1.5 text-ink-soft hover:text-gold transition-colors font-medium"
              >
                <FolderLock className="w-3.5 h-3.5 text-gold" strokeWidth={1.75} aria-hidden="true" />
                {t.footer.portalLink}
              </a>
              <span className="text-paper-line" aria-hidden="true">·</span>
              <a
                href="#admin"
                className="inline-flex items-center gap-1.5 text-ink-faint hover:text-ink transition-colors"
              >
                <Shield className="w-3.5 h-3.5" strokeWidth={1.6} aria-hidden="true" />
                {t.footer.adminLink}
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile bottom bar (hidden while BCI modal is open or #book is visible) */}
      {showMobileBar && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-bar border-t border-black/[0.06] px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onQuickBook('chamber')}
              className="rounded-full bg-paper-soft text-ink ring-1 ring-black/[0.05] py-3 text-[13.5px] font-medium active:scale-[0.98] transition whitespace-nowrap"
            >
              {t.footer.mobileVisit}
            </button>
            <button
              type="button"
              onClick={() => onQuickBook('phone')}
              className="rounded-full bg-ink text-white py-3 text-[13.5px] font-medium active:scale-[0.98] transition whitespace-nowrap"
            >
              {t.footer.mobileCall}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
