import React from 'react';
import { Building2, Phone, Check, ChevronRight } from 'lucide-react';
import { useInView } from '../hooks/useInView';
import { useLang } from '../context/LangContext';

export default function ConsultOptions({ onSelectMode }) {
  const [sectionRef, visible] = useInView();
  const { isHindi, t } = useLang();

  const options = [
    {
      mode: 'chamber',
      icon: Building2,
      title: t.consult.chamber.title,
      price: t.consult.chamber.price,
      points: t.consult.chamber.points,
      cta: t.consult.chamber.cta,
      dark: false,
    },
    {
      mode: 'phone',
      icon: Phone,
      title: t.consult.phone.title,
      price: t.consult.phone.price,
      points: t.consult.phone.points,
      cta: t.consult.phone.cta,
      dark: true,
    },
  ];

  return (
    <section id="consult" ref={sectionRef} className="section bg-paper">
      <div className="wrap">
        <div className={`text-center max-w-2xl mx-auto reveal ${visible ? 'is-visible' : ''}`}>
          <p className="eyebrow">{t.consult.eyebrow}</p>
          <h2 className="headline mt-2">{t.consult.headline}</h2>
        </div>

        <div className="mt-8 sm:mt-16 grid grid-cols-2 gap-3 sm:gap-5">
          {options.map((o, idx) => {
            const Icon = o.icon;
            return (
              <div
                key={o.mode}
                className={`reveal ${idx === 0 ? 'reveal-d1' : 'reveal-d2'} ${
                  visible ? 'is-visible' : ''
                } relative overflow-hidden rounded-[22px] sm:rounded-[28px] p-4 sm:p-10 flex flex-col hover:-translate-y-1 ${
                  o.dark
                    ? 'luxury-card-dark bg-night text-white'
                    : 'luxury-card bg-paper-soft text-ink ring-1 ring-black/[0.05]'
                }`}
              >
                {o.dark && (
                  <div
                    aria-hidden="true"
                    className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-gold-light/[0.08] blur-2xl pointer-events-none"
                  />
                )}
                <Icon
                  className={`relative w-5 h-5 sm:w-7 sm:h-7 ${o.dark ? 'text-gold-light' : 'text-gold'}`}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h3 className="relative mt-3 sm:mt-6 text-[15px] sm:text-[24px] font-semibold tracking-tight leading-tight">
                  {o.title}
                </h3>
                <p
                  className={`relative mt-1.5 font-semibold leading-none ${
                    isHindi
                      ? 'text-[26px] sm:text-[50px] tracking-normal'
                      : 'text-[32px] sm:text-[56px] tracking-tightest'
                  }`}
                >
                  {o.price}
                </p>

                <ul className="relative mt-4 sm:mt-8 space-y-2 sm:space-y-3 flex-1">
                  {o.points.map((p) => (
                    <li
                      key={p}
                      className={`flex items-start sm:items-center gap-1.5 sm:gap-3 text-[12px] sm:text-[15px] leading-snug ${
                        o.dark ? 'text-white/80' : 'text-ink-muted'
                      }`}
                    >
                      <Check
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 mt-0.5 sm:mt-0 ${
                          o.dark ? 'text-gold-light' : 'text-gold'
                        }`}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onSelectMode(o.mode)}
                  className={`relative group mt-5 sm:mt-10 inline-flex items-center justify-center gap-1 rounded-full px-3 sm:px-6 py-2.5 sm:py-3.5 text-[12px] sm:text-[15px] font-medium transition-all duration-200 active:scale-[0.98] whitespace-nowrap ${
                    o.dark
                      ? 'bg-white text-ink hover:bg-white/95'
                      : 'bg-ink text-white hover:bg-black'
                  }`}
                >
                  {o.cta}
                  <ChevronRight
                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
