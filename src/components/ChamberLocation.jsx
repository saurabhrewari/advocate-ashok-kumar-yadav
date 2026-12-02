import React from 'react';
import { MapPin, Clock, ChevronRight } from 'lucide-react';
import { LAWYER } from '../data/legalData';
import { useInView } from '../hooks/useInView';

export default function ChamberLocation() {
  const [sectionRef, visible] = useInView();

  return (
    <section id="visit" ref={sectionRef} className="section bg-paper">
      <div className="wrap">
        <div className={`text-center max-w-2xl mx-auto reveal ${visible ? 'is-visible' : ''}`}>
          <p className="eyebrow">Visit</p>
          <h2 className="headline mt-2">Find the chamber.</h2>
        </div>

        <div
          className={`reveal reveal-d1 ${
            visible ? 'is-visible' : ''
          } mt-12 sm:mt-16 rounded-[28px] bg-paper-soft overflow-hidden grid md:grid-cols-2`}
        >
          <div className="p-8 sm:p-10 flex flex-col justify-between gap-10">
            <div className="space-y-8">
              <div className="flex gap-4">
                <MapPin className="w-6 h-6 text-gold shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
                <div>
                  <p className="text-[22px] font-semibold tracking-tight">{LAWYER.chamber}</p>
                  <p className="mt-1 text-[15px] text-ink-muted leading-relaxed">
                    {LAWYER.block}
                    <br />
                    {LAWYER.court}
                    <br />
                    {LAWYER.state}
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <Clock className="w-6 h-6 text-gold shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
                <div>
                  <p className="text-[22px] font-semibold tracking-tight">{LAWYER.hours}</p>
                  <p className="mt-1 text-[15px] text-ink-muted">{LAWYER.days}</p>
                </div>
              </div>
            </div>

            <a
              href={LAWYER.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group btn-primary self-start"
            >
              Get directions
              <ChevronRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>

          <iframe
            title="District Court Rewari map"
            src="https://maps.google.com/maps?q=District%20and%20Sessions%20Court%20Rewari%20Haryana&z=15&output=embed"
            className="w-full h-72 md:h-full min-h-[300px] border-0 grayscale-[30%]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}
