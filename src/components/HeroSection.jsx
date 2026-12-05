import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useLang } from '../context/LangContext';

export default function HeroSection({ onSelectMode }) {
  const { isHindi, t } = useLang();

  return (
    <section id="top" className="relative overflow-hidden bg-night text-white">
      <picture aria-hidden="true">
        <source srcSet="/hero-bg.webp" type="image/webp" />
        <img
          src="/hero-bg.jpg"
          alt=""
          width={1376}
          height={768}
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-[75%_center] opacity-25 pointer-events-none select-none"
        />
      </picture>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-night/80 via-night/65 to-night"
      />
      <div
        aria-hidden="true"
        className="absolute -top-28 right-1/4 w-[460px] h-[460px] rounded-full bg-gold-light/[0.08] blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 inset-x-0 gold-hairline opacity-60 pointer-events-none"
      />

      <div className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-6 pb-14 sm:pt-14 sm:pb-20 lg:py-24">
        <div className="grid lg:grid-cols-12 items-center gap-6 sm:gap-10 lg:gap-8">
          <div className="order-2 lg:order-1 lg:col-span-7 text-center lg:text-left">
            <p className="rise text-[12px] sm:text-sm font-medium tracking-wide text-gold-light">
              {t.hero.court}
            </p>

            <h1
              className={`rise rise-2 mt-2 sm:mt-4 font-semibold ${
                isHindi
                  ? 'text-[32px] leading-[1.2] sm:text-[50px] lg:text-[60px] tracking-normal'
                  : 'text-[34px] leading-[1.06] sm:text-[56px] lg:text-[68px] tracking-tightest'
              }`}
            >
              {t.hero.name}
            </h1>
            <p
              className={`rise rise-2 mt-1 sm:mt-2 text-white/80 ${
                isHindi
                  ? 'text-[17px] sm:text-[24px] font-medium'
                  : 'font-serif italic text-[19px] sm:text-[28px]'
              }`}
            >
              {t.hero.role}
            </p>

            <p className="rise rise-3 mt-3 sm:mt-5 text-[15px] sm:text-[20px] text-white/75 max-w-lg mx-auto lg:mx-0 leading-relaxed">
              {t.hero.tagline}
            </p>

            <div className="rise rise-3 mt-6 sm:mt-9 grid grid-cols-2 sm:flex sm:flex-row items-center justify-center lg:justify-start gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onSelectMode('chamber')}
                className="btn-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-white text-ink px-3.5 sm:px-7 py-3 sm:py-3.5 text-[13px] sm:text-[15px] font-medium hover:bg-white/95 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-10px_rgba(255,255,255,0.3)] active:scale-[0.98] transition-all duration-200 whitespace-nowrap"
              >
                {t.hero.ctaVisit}
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('phone')}
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-1 rounded-full px-3.5 sm:px-7 py-3 sm:py-3.5 text-[13px] sm:text-[15px] font-medium text-white bg-white/[0.04] ring-1 ring-white/25 hover:bg-white/10 hover:ring-gold-light/50 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 whitespace-nowrap"
              >
                {t.hero.ctaPhone}
                <ChevronRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>

            <dl className="rise rise-4 mt-8 sm:mt-14 grid grid-cols-3 max-w-md mx-auto lg:mx-0 divide-x divide-white/10">
              <div className="pr-3 sm:pr-4">
                <dt className="text-[11px] sm:text-[12px] text-white/60">{t.hero.statExpLabel}</dt>
                <dd className="mt-1 text-[19px] sm:text-[26px] font-semibold tracking-tight">
                  {t.hero.statExpValue}
                </dd>
              </div>
              <div className="px-3 sm:px-4">
                <dt className="text-[11px] sm:text-[12px] text-white/60">{t.hero.statChamberLabel}</dt>
                <dd className="mt-1 text-[19px] sm:text-[26px] font-semibold tracking-tight">
                  {t.hero.statChamberValue}
                </dd>
              </div>
              <div className="pl-3 sm:pl-4">
                <dt className="text-[11px] sm:text-[12px] text-white/60">{t.hero.statVisitLabel}</dt>
                <dd className="mt-1 text-[19px] sm:text-[26px] font-semibold tracking-tight">
                  {t.hero.statVisitValue}
                </dd>
              </div>
            </dl>
          </div>

          <div className="order-1 lg:order-2 rise lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative w-[196px] sm:w-[270px] lg:w-[360px] aspect-[4/4.3] lg:aspect-[4/5] rounded-[26px] lg:rounded-[30px] bg-black overflow-hidden ring-1 ring-gold-light/30 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.95)]">
              <div
                aria-hidden="true"
                className="aura-breathe absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(212,188,142,0.24),transparent_65%)]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-light/60 to-transparent z-10 pointer-events-none"
              />
              <picture>
                <source srcSet="/advocate-portrait.webp" type="image/webp" />
                <img
                  src="/advocate-portrait.jpg"
                  alt={t.hero.portraitAlt}
                  width={682}
                  height={1024}
                  fetchPriority="high"
                  decoding="async"
                  className="relative w-full h-full object-cover object-top"
                />
              </picture>
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-20 lg:h-28 bg-gradient-to-t from-night via-night/75 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-3 lg:bottom-4 px-3.5 lg:px-5 flex items-center justify-between text-[11px] lg:text-[12px]">
                <span className="text-gold-light font-medium">{t.hero.chamber}</span>
                <span className="text-white/75">{t.hero.blockShort}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
