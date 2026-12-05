import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useInView } from '../hooks/useInView';
import { useLang } from '../context/LangContext';

export default function FAQSection() {
  const [open, setOpen] = useState(-1);
  const [sectionRef, visible] = useInView();
  const { t } = useLang();

  return (
    <section id="faq" ref={sectionRef} className="section bg-paper-soft">
      <div className="max-w-2xl mx-auto px-5 sm:px-8">
        <h2 className={`headline text-center reveal ${visible ? 'is-visible' : ''}`}>{t.faqs.headline}</h2>

        <div className={`mt-12 border-t border-paper-line reveal reveal-d1 ${visible ? 'is-visible' : ''}`}>
          {t.faqs.items.map((f, i) => {
            const isOpen = open === i;
            const panelId = `faq-panel-${i}`;
            return (
              <div key={i} className="border-b border-paper-line">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  className="w-full py-6 flex items-center justify-between gap-6 text-left group"
                >
                  <span
                    className={`text-[17px] sm:text-[19px] font-medium tracking-tight transition-colors ${
                      isOpen ? 'text-gold' : 'text-ink group-hover:text-ink-soft'
                    }`}
                  >
                    {f.q}
                  </span>
                  <Plus
                    className={`w-5 h-5 shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-45 text-gold' : 'text-ink-muted'
                    }`}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id={panelId}
                  aria-hidden={!isOpen}
                  className={`grid transition-all duration-300 ease-out ${
                    isOpen ? 'grid-rows-[1fr] opacity-100 pb-6' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <p className="overflow-hidden text-[15.5px] sm:text-[16px] text-ink-muted leading-relaxed">
                    {f.a}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
