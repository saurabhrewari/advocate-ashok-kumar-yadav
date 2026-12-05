import React, { useEffect } from 'react';
import { Scale } from 'lucide-react';
import { useLang } from '../context/LangContext';

export default function BCIDisclaimerModal({ isOpen, onAgree }) {
  const { lang, setLang, t } = useLang();

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bci-title"
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-md p-3 sm:p-6"
    >
      <div className="rise w-full max-w-sm rounded-[28px] bg-white p-7 text-center shadow-[0_30px_70px_-20px_rgba(0,0,0,0.5)] ring-1 ring-black/[0.06] relative z-10 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-gold-light to-transparent"
        />

        <div className="flex justify-end -mt-1 -mr-1 mb-1">
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center rounded-full bg-paper-soft p-0.5 ring-1 ring-black/[0.06]"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition ${
                lang === 'en' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              lang="hi"
              onClick={() => setLang('hi')}
              aria-pressed={lang === 'hi'}
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition ${
                lang === 'hi' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              हिन्दी
            </button>
          </div>
        </div>

        <div className="w-12 h-12 mx-auto rounded-2xl bg-gold-soft/80 inline-flex items-center justify-center">
          <Scale className="w-6 h-6 text-gold" strokeWidth={1.6} aria-hidden="true" />
        </div>
        <h2 id="bci-title" className="mt-4 text-[20px] font-semibold tracking-tight text-ink">
          {t.bci.title}
        </h2>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">{t.bci.body}</p>
        <button type="button" onClick={onAgree} className="btn-primary w-full mt-6 py-3.5">
          {t.bci.agree}
        </button>
      </div>
    </div>
  );
}
