import React, { useState, useEffect } from 'react';
import { Scale, Menu, X } from 'lucide-react';

const LINKS = [
  { label: 'Consult', href: '#consult' },
  { label: 'Practice', href: '#practice' },
  { label: 'About', href: '#about' },
  { label: 'Visit', href: '#visit' },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-white/75 backdrop-blur-xl backdrop-saturate-150 border-b border-black/5">
      <div
        aria-hidden="true"
        className="h-[2px] bg-gradient-to-r from-gold via-gold-light to-gold transition-[width] duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
      <div className="max-w-5xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
        <a href="#top" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <Scale className="w-[18px] h-[18px] text-gold" strokeWidth={1.75} aria-hidden="true" />
          <span className="text-[15px] font-semibold tracking-tight text-ink">
            Ashok Kumar Yadav
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-8" aria-label="Primary">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="text-[13px] text-ink-soft hover:text-ink transition">
              {l.label}
            </a>
          ))}
          <a href="#book" className="text-[13px] font-medium text-white bg-ink rounded-full px-4 py-1.5 hover:bg-black transition">
            Book
          </a>
        </nav>

        <button
          type="button"
          className="md:hidden w-11 h-11 inline-flex items-center justify-center -mr-2.5 text-ink rounded-full hover:bg-black/5 transition"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" /> : <Menu className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-black/5 bg-white/95 backdrop-blur-xl">
          <nav className="max-w-5xl mx-auto px-5 py-3 flex flex-col" aria-label="Mobile">
            {[...LINKS, { label: 'Book an appointment', href: '#book' }].map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="py-3.5 text-[17px] font-medium text-ink border-b border-black/5 last:border-0"
              >
                {l.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
