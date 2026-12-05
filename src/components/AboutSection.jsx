import React, { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { LAWYER } from '../data/legalData';
import { useInView } from '../hooks/useInView';
import { useLang } from '../context/LangContext';

export default function AboutSection() {
  const [sectionRef, visible] = useInView({ threshold: 0.2 });
  const [years, setYears] = useState(LAWYER.experience);
  const { isHindi, t } = useLang();

  useEffect(() => {
    if (!visible) return;
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setYears(LAWYER.experience);
      return;
    }

    let rafId;
    const duration = 850;
    const start = performance.now();
    const target = LAWYER.experience;

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setYears(Math.max(1, Math.round(1 + (target - 1) * eased)));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    setYears(1);
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [visible]);

  return (
    <section id="about" ref={sectionRef} className="relative overflow-hidden section bg-night text-white">
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 gold-hairline opacity-50 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[320px] rounded-full bg-gold-light/[0.06] blur-3xl pointer-events-none"
      />

      <div className="relative wrap text-center">
        <div className={`reveal ${visible ? 'is-visible' : ''}`}>
          <p className="text-[13px] font-semibold tracking-wide text-gold-light">{t.about.eyebrow}</p>
          <h2
            className={`mt-6 font-semibold leading-none ${
              isHindi
                ? 'text-[56px] sm:text-[96px] tracking-normal'
                : 'text-[64px] sm:text-[112px] tracking-tightest'
            }`}
          >
            <span className="tabular-nums">{years}</span>
            <span className="text-gold-light">{t.about.yearsSuffix}</span>
          </h2>
          <p className="mt-6 text-[18px] sm:text-[23px] text-white/75 max-w-2xl mx-auto leading-snug">
            {t.about.bio}
          </p>

          <div className="mt-7 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[13px] text-white/75">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] ring-1 ring-white/10 px-4 py-1.5">
              <Award className="w-3.5 h-3.5 text-gold-light shrink-0" aria-hidden="true" />
              {t.about.barCouncil}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] ring-1 ring-white/10 px-4 py-1.5">
              {t.about.barAssociation}
            </span>
          </div>
        </div>

        <div className="mt-14 sm:mt-16 grid sm:grid-cols-3 gap-px bg-white/10 rounded-[28px] overflow-hidden ring-1 ring-white/10">
          {t.about.values.map((v, idx) => (
            <div
              key={v.title}
              className={`reveal ${
                idx === 0 ? 'reveal-d1' : idx === 1 ? 'reveal-d2' : 'reveal-d3'
              } ${visible ? 'is-visible' : ''} bg-night px-6 py-10`}
            >
              <h3 className="text-[21px] sm:text-[22px] font-semibold tracking-tight">{v.title}</h3>
              <p className="mt-2 text-[15px] text-white/70 leading-relaxed">{v.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
