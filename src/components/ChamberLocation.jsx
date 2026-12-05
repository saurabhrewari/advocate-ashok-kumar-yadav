import React from 'react';
import { MapPin, Clock, ChevronRight } from 'lucide-react';
import { LAWYER } from '../data/legalData';
import { useInView } from '../hooks/useInView';
import { useLang } from '../context/LangContext';

export default function ChamberLocation() {
  const [sectionRef, visible] = useInView();
  const { t } = useLang();

  return (
    <section id="visit" ref={sectionRef} className="section bg-paper">
      <div className="wrap">
        <div className={`text-center max-w-2xl mx-auto reveal ${visible ? 'is-visible' : ''}`}>
          <p className="eyebrow">{t.location.eyebrow}</p>
          <h2 className="headline mt-2">{t.location.headline}</h2>
        </div>

        <div
          className={`reveal reveal-d1 ${
            visible ? 'is-visible' : ''
          } mt-12 sm:mt-16 rounded-[28px] bg-paper-soft ring-1 ring-black/[0.05] overflow-hidden grid md:grid-cols-2`}
        >
          <div className="p-8 sm:p-10 flex flex-col justify-between gap-10">
            <div className="space-y-8">
              <div className="flex gap-4">
                <span className="w-10 h-10 rounded-2xl bg-white ring-1 ring-black/[0.05] inline-flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-5 h-5 text-gold" strokeWidth={1.6} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[21px] sm:text-[22px] font-semibold tracking-tight">{t.location.chamber}</p>
                  <p className="mt-1 text-[15px] text-ink-muted leading-relaxed">
                    {t.location.block}
                    <br />
                    {t.location.court}
                    <br />
                    {t.location.state}
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <span className="w-10 h-10 rounded-2xl bg-white ring-1 ring-black/[0.05] inline-flex items-center justify-center shrink-0 mt-0.5">
                  <Clock className="w-5 h-5 text-gold" strokeWidth={1.6} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[21px] sm:text-[22px] font-semibold tracking-tight">{t.location.hours}</p>
                  <p className="mt-1 text-[15px] text-ink-muted">{t.location.days}</p>
                </div>
              </div>
            </div>

            <a
              href={LAWYER.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group btn-primary self-start"
            >
              {t.location.cta}
              <ChevronRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>

          <iframe
            title={t.location.mapTitle}
            src="https://maps.google.com/maps?q=District%20and%20Sessions%20Court%20Rewari%20Haryana&z=15&output=embed"
            className="w-full h-72 md:h-full min-h-[300px] border-0 grayscale-[25%]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}
