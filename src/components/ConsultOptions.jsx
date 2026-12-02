import React from 'react';
import { Building2, Phone, Check, ChevronRight } from 'lucide-react';
import { useInView } from '../hooks/useInView';

const OPTIONS = [
  {
    mode: 'chamber',
    icon: Building2,
    title: 'Chamber visit',
    price: 'Free',
    points: ['Meet in person', 'Bring your papers', 'Mon–Sat, 10 AM – 4 PM'],
    dark: false,
  },
  {
    mode: 'phone',
    icon: Phone,
    title: 'Phone advice',
    price: '₹99',
    points: ['15-minute call', 'From anywhere', 'Personal callback'],
    dark: true,
  },
];

export default function ConsultOptions({ onSelectMode }) {
  const [sectionRef, visible] = useInView();

  return (
    <section id="consult" ref={sectionRef} className="section bg-paper">
      <div className="wrap">
        <div className={`text-center max-w-2xl mx-auto reveal ${visible ? 'is-visible' : ''}`}>
          <p className="eyebrow">Consultation</p>
          <h2 className="headline mt-2">Two simple ways to begin.</h2>
        </div>

        <div className="mt-8 sm:mt-16 grid grid-cols-2 gap-3 sm:gap-5">
          {OPTIONS.map((o, idx) => {
            const Icon = o.icon;
            return (
              <div
                key={o.mode}
                className={`reveal ${idx === 0 ? 'reveal-d1' : 'reveal-d2'} ${
                  visible ? 'is-visible' : ''
                } rounded-[22px] sm:rounded-[28px] p-4 sm:p-10 flex flex-col transition-transform duration-300 hover:-translate-y-1 ${
                  o.dark
                    ? 'bg-night text-white shadow-[0_20px_50px_-24px_rgba(11,11,13,0.45)]'
                    : 'bg-paper-soft text-ink'
                }`}
              >
                <Icon
                  className={`w-5 h-5 sm:w-7 sm:h-7 ${o.dark ? 'text-gold-light' : 'text-gold'}`}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h3 className="mt-3 sm:mt-6 text-[16px] sm:text-[24px] font-semibold tracking-tight leading-tight">
                  {o.title}
                </h3>
                <p className="mt-1 text-[32px] sm:text-[56px] font-semibold tracking-tightest leading-none">
                  {o.price}
                </p>

                <ul className="mt-4 sm:mt-8 space-y-2 sm:space-y-3 flex-1">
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
                  className={`group mt-5 sm:mt-10 inline-flex items-center justify-center gap-1 rounded-full px-3 sm:px-6 py-2.5 sm:py-3.5 text-[12.5px] sm:text-[15px] font-medium transition duration-200 active:scale-[0.98] whitespace-nowrap ${
                    o.dark ? 'bg-white text-ink hover:bg-white/90' : 'bg-ink text-white hover:bg-black'
                  }`}
                >
                  {o.mode === 'chamber' ? 'Book a visit' : 'Book a call'}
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
