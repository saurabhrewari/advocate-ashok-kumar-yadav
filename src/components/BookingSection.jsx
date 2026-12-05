import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Check,
  Copy,
  Loader2,
  MapPin,
  ChevronDown,
  Smartphone,
  Calendar,
  CalendarPlus,
  Scale,
  Phone,
  Camera,
} from 'lucide-react';
import { LAWYER, PRACTICE_AREAS, TIME_SLOTS } from '../data/legalData';
import { useLang } from '../context/LangContext';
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
import { loadPlatformData, createLeadRecord, submitLeadToCloud } from '../services/platformStore';
import { downloadIcsFile } from '../lib/notifications';

const URGENCY_CHOICES = [
  { id: 'normal', key: 'standard' },
  { id: 'summons', key: 'notice' },
  { id: 'urgent', key: 'bail' },
];

export default function BookingSection({
  consultationMode,
  setConsultationMode,
  selectedCategory,
  setSelectedCategory,
  bookTrigger = 0,
}) {
  const { isHindi, t } = useLang();
  const bt = t.booking;

  const initialBooking = useMemo(() => getNextValidBooking(consultationMode), []);
  const [date, setDate] = useState(initialBooking.date);
  const [slot, setSlot] = useState(initialBooking.slot);
  const [dateNotice, setDateNotice] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [opposingParty, setOpposingParty] = useState('');
  const [urgency, setUrgency] = useState('normal');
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
  const areaDisplayTitle = t.practice?.areas?.[area.id]?.title || area.title;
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
        `${consultationMode === 'phone' ? bt.tabPhone.split(' ')[0] : bt.tabChamber.split(' ')[0]} ${bt.errors.slotsClosed} ${formatDisplayDate(next.date)}.`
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
      setDateNotice(bt.errors.pastDate);
      return;
    }

    if (isSunday(picked)) {
      const monday = nextCourtDay(picked);
      setDate(monday);
      const available = getAvailableSlots(consultationMode, monday);
      if (available.length > 0) setSlot(available[0].id);
      setDateNotice(`${bt.errors.sunday} ${formatDisplayDate(monday)}.`);
      return;
    }

    const available = getAvailableSlots(consultationMode, picked);
    if (available.length === 0) {
      const next = getNextValidBooking(consultationMode);
      setDate(next.date);
      setSlot(next.slot);
      setDateNotice(`${bt.errors.todayClosed} ${formatDisplayDate(next.date)}.`);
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

  const urgencyLabelFor = (id) => {
    const choice = URGENCY_CHOICES.find((u) => u.id === id) || URGENCY_CHOICES[0];
    return bt.urgency?.[choice.key] || choice.key;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError(bt.errors.name);
      return;
    }

    const mobileCheck = validateIndianMobile(phone);
    if (!mobileCheck.valid) {
      setError(bt.errors.phone);
      return;
    }

    if (isSunday(date) || isSlotElapsed(slotObj, date)) {
      setError(bt.errors.slot);
      return;
    }

    let cleanUtr = 'N/A';
    if (isPhone) {
      const utrCheck = validateUpiUtr(utr);
      if (!utrCheck.valid) {
        setError(bt.errors.utr);
        return;
      }
      cleanUtr = utrCheck.normalized;
    }

    const ref = `AKY-${Math.floor(1000 + Math.random() * 9000)}`;
    const trimmedOpposing = opposingParty.trim();
    const slotText = `${slotObj.label} (${slotObj.time})`;
    const urgencyEnglish =
      urgency === 'urgent' ? 'Urgent Bail' : urgency === 'summons' ? 'Court Notice' : 'Standard';

    // Save silently into local platformStore + Cloudflare KV cloud (runs conflict detection for Admin queue only;
    // never reveals existing client names to public users)
    const leadPayload = {
      ref,
      mode: consultationMode,
      name: trimmedName,
      phone: mobileCheck.normalized,
      city: city.trim() || 'Rewari',
      practiceAreaId: area.id,
      matter: area.title,
      opposingParty: trimmedOpposing,
      urgency,
      date,
      slotLabel: slotText,
      utr: cleanUtr,
      note: note.trim(),
    };
    try {
      const currentData = loadPlatformData();
      createLeadRecord(currentData, leadPayload);
    } catch {
      /* ignore local storage errors so booking flow never blocks */
    }
    submitLeadToCloud(leadPayload);

    const payload = {
      access_key: 'e6982a43-1fc4-4ef9-9766-5b0306ab6f4b',
      from_name: 'Advocate Ashok Kumar Yadav Website',
      subject: `New Booking ${ref} – ${isPhone ? '₹99 Phone Callback' : 'Free Chamber 415 Visit'} [${urgencyEnglish}]`,
      botcheck: e.target.elements['bot-field']?.value || '',
      'Booking Ref': ref,
      'Consultation Mode': isPhone ? 'Phone advice (callback)' : 'Chamber 415 visit',
      Fee: isPhone ? '₹99' : 'Free',
      'Legal Matter': area.title,
      Urgency: urgencyEnglish,
      'Preferred Date': date,
      'Time Slot': slotText,
      'Client Name': trimmedName,
      'Mobile Number': mobileCheck.normalized,
      'City / Village': city.trim() || 'Rewari',
      'Opposing Party': trimmedOpposing || 'Not specified',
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
      matter: areaDisplayTitle,
      matterEn: area.title,
      date,
      slotId: slotObj.id,
      slotLabel: `${bt.slots?.[slotObj.id] || slotObj.label} (${slotObj.time})`,
      urgency,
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
    setOpposingParty('');
    setUrgency('normal');
    setNote('');
    setUtr('');
    setError('');
  };

  return (
    <section id="book" ref={sectionRef} className="section bg-paper">
      <div className="max-w-xl mx-auto px-5 sm:px-8">
        <div className={`text-center reveal ${visible ? 'is-visible' : ''}`}>
          <p className="eyebrow">{bt.eyebrow}</p>
          <h2 className="headline mt-2">{bt.headline}</h2>
        </div>

        {/* Segmented control */}
        <div
          className="mt-10 p-1 rounded-full bg-paper-soft grid grid-cols-2 text-[14px] font-medium"
          role="tablist"
          aria-label="Consultation type"
        >
          {[
            { id: 'chamber', label: bt.tabChamber },
            { id: 'phone', label: bt.tabPhone },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={consultationMode === tab.id}
              onClick={() => {
                setConsultationMode(tab.id);
                setConfirmed(null);
                setDateNotice('');
                setError('');
              }}
              className={`py-2.5 rounded-full transition ${
                consultationMode === tab.id
                  ? 'bg-white text-ink shadow-[0_1px_4px_rgba(0,0,0,0.12)]'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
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
                        {confirmed.mode === 'phone' ? bt.pass.phoneTitle : bt.pass.chamberTitle}
                      </p>
                      <h3 className="text-[22px] font-semibold tracking-tight leading-tight">
                        {bt.pass.confirmed}
                      </h3>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] text-white/60">{bt.pass.ref}</p>
                    <p className="font-mono text-[14px] font-semibold text-gold-light">
                      {confirmed.ref}
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-6 sm:px-8 space-y-5">
                {deliveryStatus === 'sending' && (
                  <p className="text-[12.5px] text-ink-muted flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-gold" aria-hidden="true" />
                    {bt.pass.notifying}
                  </p>
                )}
                {deliveryStatus === 'sent' && (
                  <p className="text-[12.5px] text-emerald-700 font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    {bt.pass.sent}
                  </p>
                )}
                {deliveryStatus === 'failed' && (
                  <div className="rounded-xl bg-red-50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px] text-red-700">
                    <span>{bt.pass.failed}</span>
                    <button
                      type="button"
                      onClick={() => lastPayloadRef.current && deliverBooking(lastPayloadRef.current)}
                      className="font-semibold underline underline-offset-2"
                    >
                      {bt.pass.retry}
                    </button>
                  </div>
                )}

                <dl className="grid grid-cols-2 gap-4 text-[14px]">
                  <div>
                    <dt className="text-[12px] text-ink-faint">{bt.pass.client}</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{confirmed.name}</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-ink-faint">{bt.pass.fee}</dt>
                    <dd className="mt-0.5 font-semibold text-gold">
                      {confirmed.mode === 'phone' ? bt.pass.feePhone : bt.pass.feeChamber}
                    </dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="text-[12px] text-ink-faint flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-gold" aria-hidden="true" /> {bt.pass.matter}
                    </dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {confirmed.matter}
                      {confirmed.urgency && confirmed.urgency !== 'normal' && (
                        <span className="ml-2 inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800">
                          {urgencyLabelFor(confirmed.urgency)}
                        </span>
                      )}
                    </dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="text-[12px] text-ink-faint flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-gold" aria-hidden="true" />{' '}
                      {bt.pass.dateSlot}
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
                          {bt.pass.callbackOn}{' '}
                          <span className="font-mono">+91 {confirmed.phone}</span>
                        </p>
                        <p className="text-[12.5px] text-ink-faint mt-0.5">
                          {bt.pass.utr}: <span className="font-mono">{confirmed.utr}</span>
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
                      ? bt.pass.screenshotPhone
                      : bt.pass.screenshotChamber}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() =>
                  downloadIcsFile({
                    ref: confirmed.ref,
                    mode: confirmed.mode,
                    matter: confirmed.matterEn || confirmed.matter,
                    date: confirmed.date,
                    slotId: confirmed.slotId,
                    clientName: confirmed.name,
                  })
                }
                className="btn-gold py-3.5"
              >
                <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                {bt.pass.addToCalendar}
              </button>

              {confirmed.mode !== 'phone' && (
                <a
                  href={LAWYER.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary py-3.5"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" /> {bt.pass.getDirections}
                </a>
              )}
              <button type="button" onClick={reset} className="btn-ghost justify-center py-2">
                {bt.pass.bookAnother}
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
              <label
                htmlFor="booking-matter"
                className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
              >
                {bt.matterLabel}
              </label>
              <div className="relative">
                <select
                  id="booking-matter"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="field appearance-none pr-11 cursor-pointer"
                >
                  {PRACTICE_AREAS.map((a) => {
                    const tr = t.practice?.areas?.[a.id];
                    return (
                      <option key={a.id} value={a.id}>
                        {tr ? `${tr.title} — ${tr.secondary}` : `${a.title} — ${a.hi}`}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-ink-faint pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-date"
                className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
              >
                {bt.dateLabel}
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
                {bt.slotLabel}
              </span>
              <div
                className={`grid gap-2 ${slots.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
                role="group"
                aria-label={bt.slotLabel}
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
                        {elapsed ? bt.slotClosed : bt.slots?.[s.id] || s.label}
                      </span>
                      <span className="block text-[15px] font-medium">{s.time}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Urgency Tag Selector */}
            <div>
              <span className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1">
                {bt.urgencyLabel}
              </span>
              <div
                className="grid grid-cols-3 gap-2"
                role="group"
                aria-label={bt.urgencyLabel}
              >
                {URGENCY_CHOICES.map((u) => {
                  const active = urgency === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setUrgency(u.id)}
                      className={`rounded-2xl py-2.5 px-2 text-[13px] font-medium transition ${
                        active
                          ? u.id === 'urgent'
                            ? 'bg-red-700 text-white shadow-sm'
                            : 'bg-ink text-white shadow-sm'
                          : 'bg-paper-soft text-ink-soft hover:bg-black/[0.06]'
                      }`}
                    >
                      {bt.urgency?.[u.key]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-name"
                className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
              >
                {bt.nameLabel}
              </label>
              <input
                id="booking-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={bt.namePlaceholder}
                autoComplete="name"
                className="field"
              />
            </div>

            <div>
              <label
                htmlFor="booking-phone"
                className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
              >
                {bt.phoneLabel}
              </label>
              <input
                id="booking-phone"
                required
                type="tel"
                inputMode="numeric"
                maxLength={18}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={bt.phonePlaceholder}
                autoComplete="tel-national"
                className="field"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-city"
                  className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
                >
                  {bt.cityLabel}{' '}
                  <span className="text-ink-faint font-normal">{bt.optional}</span>
                </label>
                <input
                  id="booking-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={bt.cityPlaceholder}
                  autoComplete="address-level2"
                  className="field"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-opposing"
                  className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
                >
                  {bt.opposingPartyLabel}{' '}
                  <span className="text-ink-faint font-normal">{bt.optional}</span>
                </label>
                <input
                  id="booking-opposing"
                  value={opposingParty}
                  onChange={(e) => setOpposingParty(e.target.value)}
                  placeholder={bt.opposingPartyPlaceholder}
                  className="field"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-note"
                className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
              >
                {bt.noteLabel}{' '}
                <span className="text-ink-faint font-normal">{bt.optional}</span>
              </label>
              <textarea
                id="booking-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={bt.notePlaceholder}
                className="field resize-none"
              />
            </div>

            {isPhone && (
              <div className="rounded-3xl bg-paper-soft p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[15px] font-semibold text-ink block">
                      {bt.upiTitle}
                    </span>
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
                    {copied ? bt.copied : bt.copyId}
                  </button>
                </div>

                <a
                  href={upiUri}
                  className="w-full min-h-[44px] rounded-2xl bg-white ring-1 ring-gold/30 px-4 py-2.5 text-[14px] font-medium text-gold inline-flex items-center justify-center gap-2 hover:bg-gold-soft transition active:scale-[0.98]"
                >
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  {bt.payUpiApp}
                </a>

                <div>
                  <label
                    htmlFor="booking-utr"
                    className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
                  >
                    {bt.utrLabel}
                  </label>
                  <input
                    id="booking-utr"
                    required={isPhone}
                    value={utr}
                    onChange={(e) => setUtr(e.target.value.replace(/[^\d\s]/g, '').slice(0, 16))}
                    placeholder={bt.utrPlaceholder}
                    inputMode="numeric"
                    className="field bg-white"
                  />
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="text-[14px] font-medium text-red-700 text-center bg-red-50 rounded-2xl px-4 py-3"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              className={`${isPhone ? 'btn-gold' : 'btn-primary'} w-full py-4 disabled:opacity-60`}
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : null}
              {sending ? bt.sending : isPhone ? bt.submitCall : bt.submitVisit}
            </button>

            <p className="text-center text-[12.5px] text-ink-faint">{bt.privacyNote}</p>
          </form>
        )}
      </div>
    </section>
  );
}
