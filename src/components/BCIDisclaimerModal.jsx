import React, { useEffect } from 'react';
import { Scale } from 'lucide-react';

export default function BCIDisclaimerModal({ isOpen, onAgree }) {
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
      <div className="rise w-full max-w-sm rounded-[28px] bg-white p-7 text-center shadow-2xl relative z-10">
        <Scale className="w-8 h-8 mx-auto text-gold" strokeWidth={1.5} aria-hidden="true" />
        <h2 id="bci-title" className="mt-4 text-[20px] font-semibold tracking-tight">
          Before you continue
        </h2>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">
          As per the rules of the Bar Council of India, advocates are not permitted to solicit work or advertise. You are
          visiting to learn about Advocate Ashok Kumar Yadav for your own information.
        </p>
        <button type="button" onClick={onAgree} className="btn-primary w-full mt-6 py-3.5">
          I Agree
        </button>
      </div>
    </div>
  );
}
