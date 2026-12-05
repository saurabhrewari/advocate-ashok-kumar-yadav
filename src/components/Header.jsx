import React, { useState, useEffect } from 'react';
import { Scale, Menu, X, FolderLock } from 'lucide-react';
import { useLang } from '../context/LangContext';

export default function Header() {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const { lang, setLang, t } = useLang();

  const links = [
    { label: t.header.consult, href: '#consult' },
    { label: t.header.practice, href: '#practice' },
    { label: t.header.about, href: '#about' },
    { label: t.header.visit, href: '#visit' },
  ];

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const LangToggle = ({ compact = false }) => (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex items-center rounded-full bg-paper-soft p-0.5 ring-1 ring-black/[0.06] shrink-0"
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        aria-label={t.header.switchToEnglish}
        className={`rounded-full font-medium transition-all duration-200 ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-[11.5px]'
        } ${
          lang === 'en'
            ? 'bg-white text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)]'
            : 'text-ink-muted hover:text-ink'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        lang="hi"
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
        aria-label={t.header.switchToHindi}
        className={`rounded-full font-medium transition-all duration-200 ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-[11.5px]'
        } ${
          lang === 'hi'
            ? 'bg-white text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)]'
            : 'text-ink-muted hover:text-ink'
        }`}
      >
        हिन्दी
      </button>
    </div>
  );

  return (
    <header className="sticky top-0 z-40 glass-header border-b border-black/[0.06]">
      <div
        aria-hidden="true"
        className="h-[2px] bg-gradient-to-r from-gold via-gold-light to-gold transition-[width] duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-2">
        <a
          href="#top"
          className="flex items-center gap-2 min-w-0 shrink"
          onClick={() => setOpen(false)}
        >
          <Scale className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] text-gold shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="text-[14px] sm:text-[15px] font-semibold tracking-tight text-ink truncate">
            {t.header.brand}
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-6 lg:gap-7 shrink-0" aria-label="Primary">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-[13px] text-ink-soft hover:text-ink transition-colors whitespace-nowrap"
            >
              {l.label}
            </a>
          ))}
          <a
            href="#portal"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gold hover:text-gold-hover transition-colors whitespace-nowrap"
          >
            <FolderLock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            {t.header.portal}
          </a>
          <LangToggle />
          <a
            href="#book"
            className="text-[13px] font-medium text-white bg-ink rounded-full px-4 py-1.5 hover:bg-black hover:-translate-y-[1px] active:scale-[0.98] transition-all whitespace-nowrap"
          >
            {t.header.book}
          </a>
        </nav>

        <div className="md:hidden flex items-center gap-1.5 shrink-0">
          <LangToggle compact />
          <button
            type="button"
            className="w-10 h-10 inline-flex items-center justify-center -mr-2 text-ink rounded-full hover:bg-black/5 transition"
            aria-label={open ? t.header.closeMenu : t.header.openMenu}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-black/5 bg-white/95 backdrop-blur-xl">
          <nav className="max-w-5xl mx-auto px-5 py-3 flex flex-col" aria-label="Mobile">
            {[
              ...links,
              { label: t.header.portal, href: '#portal', accent: true },
              { label: t.header.bookFull, href: '#book' },
            ].map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={`py-3.5 text-[16px] font-medium border-b border-black/5 last:border-0 flex items-center justify-between ${
                  l.accent ? 'text-gold' : 'text-ink'
                }`}
              >
                <span>{l.label}</span>
                {l.accent && <FolderLock className="w-4 h-4 text-gold" strokeWidth={1.75} aria-hidden="true" />}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
