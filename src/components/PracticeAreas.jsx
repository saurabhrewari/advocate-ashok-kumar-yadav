import React from 'react';
import { Landmark, ShieldCheck, Scale, Users, FileText, Car, ArrowUpRight } from 'lucide-react';
import { PRACTICE_AREAS } from '../data/legalData';
import { useInView } from '../hooks/useInView';

const ICONS = { Landmark, ShieldCheck, Scale, Users, FileText, Car };
const DELAYS = ['reveal-d1', 'reveal-d2', 'reveal-d3', 'reveal-d4', 'reveal-d5', 'reveal-d6'];

export default function PracticeAreas({ selectedCategory, onSelectPracticeArea }) {
  const [sectionRef, visible] = useInView();

  return (
    <section id="practice" ref={sectionRef} className="section bg-paper-soft">
      <div className="wrap">
        <div className={`text-center max-w-2xl mx-auto reveal ${visible ? 'is-visible' : ''}`}>
          <p className="eyebrow">Practice</p>
          <h2 className="headline mt-2">What we handle.</h2>
          <p className="lede mt-4">Tap your matter to book.</p>
        </div>

        <div className="mt-12 sm:mt-16 grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {PRACTICE_AREAS.map((a, idx) => {
            const Icon = ICONS[a.icon] || Scale;
            const active = selectedCategory === a.id;
            return (
              <button
                key={a.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectPracticeArea(a.id)}
                className={`reveal ${DELAYS[idx] || ''} ${
                  visible ? 'is-visible' : ''
                } group relative text-left rounded-[22px] bg-white p-5 sm:p-7 min-h-[168px] sm:min-h-[200px] flex flex-col justify-between transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_40px_-14px_rgba(0,0,0,0.16)] active:scale-[0.98] ${
                  active ? 'ring-2 ring-gold' : 'ring-1 ring-black/[0.05]'
                }`}
              >
                <div className="flex items-start justify-between">
                  <Icon
                    className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${active ? 'text-gold' : 'text-ink'}`}
                    strokeWidth={1.4}
                    aria-hidden="true"
                  />
                  <ArrowUpRight
                    className="w-4 h-4 text-ink-faint group-hover:text-gold group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition duration-200"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-6">
                  <h3 className="text-[16px] sm:text-[20px] font-semibold tracking-tight text-ink leading-tight">
                    {a.title}
                  </h3>
                  <p lang="hi" className="mt-1 text-[12.5px] sm:text-[13px] text-gold font-medium">
                    {a.hi}
                  </p>
                  <p className="mt-1.5 text-[12px] sm:text-[13px] text-ink-faint leading-snug">
                    {a.sub}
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
