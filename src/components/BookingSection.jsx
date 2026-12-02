import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Check,
  Copy,
  Loader2,
  MapPin,
  ChevronDown,
  Smartphone,
  Calendar,
  Scale,
  Phone,
  Camera,
} from 'lucide-react';
import { LAWYER, PRACTICE_AREAS, TIME_SLOTS } from '../data/legalData';
import {
  formatLocalDate,
  isSunday,
  isSlotElapsed,
  getModeSlots,
  getAvailableSlots,
  getNextValidBooking,
  nextCourtDay,
  validateIndianMobile,
  validateUpiUtr,
  formatDisplayDate,
  buildUpiUri,
} from '../utils/bookingHelpers';
import { useInView } from '../hooks/useInView';

export default function BookingSection({
  consultationMode,
  setConsultationMode,
  selectedCategory,
  setSelectedCategory,
  bookTrigger = 0,
}) {
  const initialBooking = useMemo(() => getNextValidBooking(consultationMode), []);
  const [date, setDate] = useState(initialBooking.date);
  const [slot, setSlot] = useState(initialBooking.slot);
  const [dateNotice, setDateNotice] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [note, setNote] = useState('');
  const [utr, setUtr] = useState('');
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState('idle');
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(null);
  const [sectionRef, visible] = useInView();
  const copyTimerRef = useRef(null);
  const lastPayloadRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const isPhone = consultationMode === 'phone';
  const slots = getModeSlots(consultationMode);
  const area = PRACTICE_AREAS.find((a) => a.id === selectedCategory) || PRACTICE_AREAS[0];
  const slotObj = TIME_SLOTS.find((s) => s.id === slot) || slots[0];
  const minDate = formatLocalDate();

  // Clear confirmation pass if mode, category, or external CTA trigger changes
  useEffect(() => {
    setConfirmed(null);
    setError('');
  }, [consultationMode, selectedCategory, bookTrigger]);

  // Keep date & slot valid whenever mode or date changes
  useEffect(() => {
    const available = getAvailableSlots(consultationMode, date);
    if (available.length === 0) {
      const next = getNextValidBooking(consultationMode);
      setDate(next.date);
      setSlot(next.slot);
      setDateNotice(
        `${consultationMode === 'phone' ? 'Phone' : 'Chamber'} slots for ${formatDisplayDate(date)} have closed. Moved to ${formatDisplayDate(next.date)}.`
      );
      return;
    }
    if (!available.some((s) => s.id === slot)) {
      setSlot(available[0].id);
    }
  }, [consultationMode, date]);

  const handleDateChange = (e) => {
    const picked = e.target.value;
    setDateNotice('');
    setError('');
    if (!picked) return;

    if (picked < minDate) {
      const next = getNextValidBooking(consultationMode);
      setDate(next.date);
      setSlot(next.slot);
      setDateNotice('Past dates are unavailable. Selected the next open court day.');
      return;
    }

    if (isSunday(picked)) {
      const monday = nextCourtDay(picked);
      setDate(monday);
      const available = getAvailableSlots(consultationMode, monday);
      if (available.length > 0) setSlot(available[0].id);
      setDateNotice(`Court is closed on Sundays. Moved to ${formatDisplayDate(monday)}.`);
      return;
    }

    const available = getAvailableSlots(consultationMode, picked);
    if (available.length === 0) {
      const next = getNextValidBooking(consultationMode);
      setDate(next.date);
      setSlot(next.slot);
      setDateNotice(`Today's slots have closed. Moved to ${formatDisplayDate(next.date)}.`);
      return;
    }

    setDate(picked);
    if (!available.some((s) => s.id === slot)) {
      setSlot(available[0].id);
    }
  };

  const copyUpi = async () => {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(LAWYER.upiId);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = LAWYER.upiId;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, 99999);
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    }
  };

  const upiUri = useMemo(
    () =>
      buildUpiUri({
        upiId: LAWYER.upiId,
        payeeName: LAWYER.name,
        amount: 99,
        note: `Phone Advice - ${area.title}`,
      }),
    [area.title]
  );

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }

    const mobileCheck = validateIndianMobile(phone);
    if (!mobileCheck.valid) {
      setError('Please enter a valid 10-digit Indian mobile number (starting with 6–9).');
      return;
    }

    if (isSunday(date) || isSlotElapsed(slotObj, date)) {
      setError('This date or slot is no longer available. Please choose an open slot.');
      return;
    }

    let cleanUtr = 'N/A';
    if (isPhone) {
      const utrCheck = validateUpiUtr(utr);
      if (!utrCheck.valid) {
        setError('Please enter the 12-digit UPI reference / UTR number after paying ₹99.');
        return;
      }
      cleanUtr = utrCheck.normalized;
    }

    const ref = `AKY-${Math.floor(1000 + Math.random() * 9000)}`;
    const payload = {
      access_key: 'e6982a43-1fc4-4ef9-9766-5b0306ab6f4b',
      from_name: 'Advocate Ashok Kumar Yadav Website',
      subject: `New Booking ${ref} – ${isPhone ? '₹99 Phone Callback' : 'Free Chamber 415 Visit'}`,
      botcheck: e.target.elements['bot-field']?.value || '',
      'Booking Ref': ref,
      'Consultation Mode': isPhone ? 'Phone advice (callback)' : 'Chamber 415 visit',
      Fee: isPhone ? '₹99' : 'Free',
      'Legal Matter': area.title,
      'Preferred Date': date,
      'Time Slot': `${slotObj.label} (${slotObj.time})`,
      'Client Name': trimmedName,
      'Mobile Number': mobileCheck.normalized,
      'City / Village': city.trim() || 'Rewari',
      'UPI Reference (UTR)': cleanUtr,
      'Brief Matter': note.trim() || '—',
    };

    lastPayloadRef.current = payload;

    // Show Visit / Callback Pass immediately (0ms perceived wait) while delivering in background
    setConfirmed({
      ref,
      mode: consultationMode,
      name: trimmedName,
      phone: mobileCheck.normalized,
      city: city.trim(),
      matter: area.title,
      date,
      slotLabel: `${slotObj.label} (${slotObj.time})`,
      utr: cleanUtr,
    });
    deliverBooking(payload);
  };

  const deliverBooking = async (payload) => {
    setSending(true);
    setDeliveryStatus('sending');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Submission failed');
      setDeliveryStatus('sent');
    } catch {
      setDeliveryStatus('failed');
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    const next = getNextValidBooking(consultationMode);
    setConfirmed(null);
    setDate(next.date);
    setSlot(next.slot);
    setDateNotice('');
    setName('');
    setPhone('');
    setCity('');
    setNote('');
    setUtr('');
    setError('');
  };

  return (
    <section id="book" ref={sectionRef} className="section bg-paper">
      <div className="max-w-xl mx-auto px-5 sm:px-8">
        <div className={`text-center reveal ${visible ? 'is-visible' : ''}`}>
          <p className="eyebrow">Appointment</p>
          <h2 className="headline mt-2">Book in a minute.</h2>
        </div>

        {/* Segmented control */}
        <div
          className="mt-10 p-1 rounded-full bg-paper-soft grid grid-cols-2 text-[14px] font-medium"
          role="tablist"
          aria-label="Consultation type"
        >
          {[
            { id: 'chamber', label: 'Chamber · Free' },
            { id: 'phone', label: 'Phone · ₹99' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={consultationMode === t.id}
              onClick={() => {
                setConsultationMode(t.id);
                setConfirmed(null);
                setDateNotice('');
                setError('');
              }}
              className={`py-2.5 rounded-full transition ${
                consultationMode === t.id
                  ? 'bg-white text-ink shadow-[0_1px_4px_rgba(0,0,0,0.12)]'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {confirmed ? (
          <div className="mt-10 rise" aria-live="polite">
            {/* Screenshot-ready Pass */}
            <div className="rounded-[28px] overflow-hidden ring-1 ring-black/10 shadow-[0_24px_60px_-24px_rgba(11,11,13,0.28)] bg-white">
              <div className="bg-night text-white px-6 py-6 sm:px-8">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="check-badge w-11 h-11 rounded-full bg-gold-light/15 ring-1 ring-gold-light/40 flex items-center justify-center shrink-0">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-6 h-6 text-gold-light"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path className="check-path" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-gold-light font-semibold">
                        {confirmed.mode === 'phone' ? 'Phone Callback Pass' : 'Chamber 415 Visit Pass'}
                      </p>
                      <h3 className="text-[22px] font-semibold tracking-tight leading-tight">
                        Booking confirmed
                      </h3>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] text-white/60">Ref</p>
                    <p className="font-mono text-[14px] font-semibold text-gold-light">{confirmed.ref}</p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-6 sm:px-8 space-y-5">
                {deliveryStatus === 'sending' && (
                  <p className="text-[12.5px] text-ink-muted flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-gold" aria-hidden="true" />
                    Notifying Advocate Ashok&apos;s chamber…
                  </p>
                )}
                {deliveryStatus === 'sent' && (
                  <p className="text-[12.5px] text-emerald-700 font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Sent to Advocate Ashok&apos;s chamber
                  </p>
                )}
                {deliveryStatus === 'failed' && (
                  <div className="rounded-xl bg-red-50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px] text-red-700">
                    <span>Network delayed sending.</span>
                    <button
                      type="button"
                      onClick={() => lastPayloadRef.current && deliverBooking(lastPayloadRef.current)}
                      className="font-semibold underline underline-offset-2"
                    >
                      Retry
                    </button>
                  </div>
                )}
                <dl className="grid grid-cols-2 gap-4 text-[14px]">
                  <div>
                    <dt className="text-[12px] text-ink-faint">Client</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{confirmed.name}</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-ink-faint">Fee</dt>
                    <dd className="mt-0.5 font-semibold text-gold">
                      {confirmed.mode === 'phone' ? '₹99 · Paid via UPI' : 'Free · First visit'}
                    </dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="text-[12px] text-ink-faint flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-gold" aria-hidden="true" /> Legal matter
                    </dt>
                    <dd className="mt-0.5 font-medium text-ink">{confirmed.matter}</dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="text-[12px] text-ink-faint flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-gold" aria-hidden="true" /> Date &amp; slot
                    </dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {formatDisplayDate(confirmed.date)} · {confirmed.slotLabel}
                    </dd>
                  </div>
                </dl>

                <div className="border-t border-dashed border-paper-line pt-4">
                  {confirmed.mode === 'phone' ? (
                    <div className="flex items-start gap-3 text-[14px]">
                      <Phone className="w-4 h-4 text-gold shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-medium text-ink">
                          Callback on <span className="font-mono">+91 {confirmed.phone}</span>
                        </p>
                        <p className="text-[12.5px] text-ink-faint mt-0.5">
                          UPI UTR: <span className="font-mono">{confirmed.utr}</span>
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 text-[14px]">
                      <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-medium text-ink">
                          {LAWYER.chamber}, {LAWYER.block}
                        </p>
                        <p className="text-[12.5px] text-ink-faint mt-0.5">
                          {LAWYER.court}, {LAWYER.state}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-paper-soft px-4 py-3 flex items-center gap-2.5 text-[12.5px] text-ink-soft">
                  <Camera className="w-4 h-4 text-gold shrink-0" aria-hidden="true" />
                  <span>
                    {confirmed.mode === 'phone'
                      ? 'Save a screenshot of this pass for your reference.'
                      : 'Take a screenshot of this pass & bring copies of your case papers.'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              {confirmed.mode !== 'phone' && (
                <a
                  href={LAWYER.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary py-3.5"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" /> Get directions to Chamber 415
                </a>
              )}
              <button type="button" onClick={reset} className="btn-ghost justify-center py-2">
                Book another appointment
              </button>
            </div>
          </div>
        ) : (
          <form
            name="consultation-booking"
            method="POST"
            onSubmit={submit}
            noValidate
            className="mt-8 space-y-4"
          >
            <p hidden>
              <label>
                Leave empty <input name="bot-field" tabIndex={-1} autoComplete="off" />
              </label>
            </p>

            <div>
              <label htmlFor="booking-matter" className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1">
                Legal matter
              </label>
              <div className="relative">
                <select
                  id="booking-matter"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="field appearance-none pr-11 cursor-pointer"
                >
                  {PRACTICE_AREAS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} — {a.hi}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-ink-faint pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label htmlFor="booking-date" className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1">
                Preferred date (Mon – Sat)
              </label>
              <input
                id="booking-date"
                type="date"
                min={minDate}
                value={date}
                onChange={handleDateChange}
                className="field"
              />
              {dateNotice && (
                <p role="status" className="mt-1.5 ml-1 text-[12.5px] text-gold font-medium">
                  {dateNotice}
                </p>
              )}
            </div>

            <div>
              <span className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1">
                Time slot
              </span>
              <div
                className={`grid gap-2 ${slots.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
                role="group"
                aria-label="Preferred time slot"
              >
                {slots.map((s) => {
                  const elapsed = isSlotElapsed(s, date);
                  const active = slot === s.id && !elapsed;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={elapsed}
                      aria-pressed={active}
                      onClick={() => setSlot(s.id)}
                      className={`rounded-2xl py-3 px-2 text-center transition ${
                        elapsed
                          ? 'bg-paper-soft/60 text-ink-faint/60 cursor-not-allowed line-through'
                          : active
                          ? 'bg-ink text-white shadow-[0_4px_14px_-4px_rgba(0,0,0,0.35)]'
                          : 'bg-paper-soft text-ink hover:bg-black/[0.06]'
                      }`}
                    >
                      <span className="block text-[12px] opacity-80">
                        {elapsed ? 'Closed' : s.label}
                      </span>
                      <span className="block text-[15px] font-medium">{s.time}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="booking-name" className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1">
                Your name
              </label>
              <input
                id="booking-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                autoComplete="name"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="booking-phone" className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1">
                Mobile number
              </label>
              <input
                id="booking-phone"
                required
                type="tel"
                inputMode="numeric"
                maxLength={18}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                autoComplete="tel-national"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="booking-city" className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1">
                City or village <span className="text-ink-faint font-normal">(optional)</span>
              </label>
              <input
                id="booking-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Rewari, Bawal, Kosli"
                autoComplete="address-level2"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="booking-note" className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1">
                Brief note <span className="text-ink-faint font-normal">(optional)</span>
              </label>
              <textarea
                id="booking-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="A short line about your matter"
                className="field resize-none"
              />
            </div>

            {isPhone && (
              <div className="rounded-3xl bg-paper-soft p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[15px] font-semibold text-ink block">Pay ₹99 by UPI</span>
                    <p className="mt-0.5 text-[13.5px] text-ink-muted font-mono break-all">
                      {LAWYER.upiId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={copyUpi}
                    className="min-h-[40px] px-3.5 rounded-full bg-white ring-1 ring-black/10 text-[13px] font-medium text-gold inline-flex items-center gap-1.5 shrink-0 hover:bg-gold-soft transition active:scale-[0.98]"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {copied ? 'Copied' : 'Copy ID'}
                  </button>
                </div>

                <a
                  href={upiUri}
                  className="w-full min-h-[44px] rounded-2xl bg-white ring-1 ring-gold/30 px-4 py-2.5 text-[14px] font-medium text-gold inline-flex items-center justify-center gap-2 hover:bg-gold-soft transition active:scale-[0.98]"
                >
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  Pay ₹99 in UPI app (GPay / PhonePe / Paytm)
                </a>

                <div>
                  <label htmlFor="booking-utr" className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1">
                    12-digit UPI reference (UTR)
                  </label>
                  <input
                    id="booking-utr"
                    required={isPhone}
                    value={utr}
                    onChange={(e) => setUtr(e.target.value.replace(/[^\d\s]/g, '').slice(0, 16))}
                    placeholder="e.g. 432198765432"
                    inputMode="numeric"
                    className="field bg-white"
                  />
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-[14px] font-medium text-red-700 text-center bg-red-50 rounded-2xl px-4 py-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              className={`${isPhone ? 'btn-gold' : 'btn-primary'} w-full py-4 disabled:opacity-60`}
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : null}
              {sending ? 'Sending…' : isPhone ? 'Request callback' : 'Confirm visit'}
            </button>

            <p className="text-center text-[12.5px] text-ink-faint">Your details stay private.</p>
          </form>
        )}
      </div>
    </section>
  );
}
