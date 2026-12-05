import React from 'react';
import { Landmark, ShieldCheck, Scale, Users, FileText, Car, ArrowUpRight } from 'lucide-react';
import { PRACTICE_AREAS } from '../data/legalData';
import { useInView } from '../hooks/useInView';
import { useLang } from '../context/LangContext';

const ICONS = { Landmark, ShieldCheck, Scale, Users, FileText, Car };
const DELAYS = ['reveal-d1', 'reveal-d2', 'reveal-d3', 'reveal-d4', 'reveal-d5', 'reveal-d6'];

export default function PracticeAreas({ selectedCategory, onSelectPracticeArea }) {
  const [sectionRef, visible] = useInView();
  const { isHindi, t } = useLang();

  return (
    <section id="practice" ref={sectionRef} className="section bg-paper-soft">
      <div className="wrap">
        <div className={`text-center max-w-2xl mx-auto reveal ${visible ? 'is-visible' : ''}`}>
          <p className="eyebrow">{t.practice.eyebrow}</p>
          <h2 className="headline mt-2">{t.practice.headline}</h2>
          <p className="lede mt-4">{t.practice.lede}</p>
        </div>

        <div className="mt-12 sm:mt-16 grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {PRACTICE_AREAS.map((a, idx) => {
            const Icon = ICONS[a.icon] || Scale;
            const active = selectedCategory === a.id;
            const copy = t.practice.areas[a.id] || {
              title: a.title,
              secondary: a.hi,
              sub: a.sub,
            };

            return (
              <button
                key={a.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectPracticeArea(a.id)}
                className={`reveal ${DELAYS[idx] || ''} ${
                  visible ? 'is-visible' : ''
                } luxury-card group relative text-left rounded-[22px] bg-white p-5 sm:p-7 min-h-[168px] sm:min-h-[200px] flex flex-col justify-between hover:-translate-y-1 active:scale-[0.98] ${
                  active ? 'ring-2 ring-gold shadow-[0_14px_34px_-16px_rgba(125,94,43,0.28)]' : 'ring-1 ring-black/[0.05]'
                }`}
              >
                <div className="flex items-start justify-between">
                  <span
                    className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl inline-flex items-center justify-center transition-colors duration-200 ${
                      active ? 'bg-gold-soft text-gold' : 'bg-paper-soft text-ink group-hover:bg-gold-soft/70 group-hover:text-gold'
                    }`}
                  >
                    <Icon
                      className="w-5 h-5 sm:w-6 sm:h-6"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </span>
                  <ArrowUpRight
                    className="w-4 h-4 text-ink-faint group-hover:text-gold group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition duration-200"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-5">
                  <h3 className="text-[15.5px] sm:text-[20px] font-semibold tracking-tight text-ink leading-snug">
                    {copy.title}
                  </h3>
                  <p
                    lang={isHindi ? 'en' : 'hi'}
                    className="mt-1 text-[12px] sm:text-[13px] text-gold font-medium"
                  >
                    {copy.secondary}
                  </p>
                  <p className="mt-1.5 text-[12px] sm:text-[13px] text-ink-faint leading-snug">
                    {copy.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
