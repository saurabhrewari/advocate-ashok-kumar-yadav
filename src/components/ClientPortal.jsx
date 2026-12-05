import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Calendar,
  Scale,
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  Building2,
  Lock,
  LogOut,
  Plus,
  UserCheck,
  Download,
} from 'lucide-react';
import { useLang } from '../context/LangContext';
import { LAWYER } from '../data/legalData';
import { formatDisplayDate } from '../utils/bookingHelpers';
import {
  CASE_STAGES,
  loadPlatformData,
  findClientCase,
  uploadClientDocMetadata,
  decodeClientInviteToken,
  upsertInvitedCase,
  lookupPortalCloud,
  uploadPortalDocCloud,
} from '../services/platformStore';

export default function ClientPortal({ onBack }) {
  const { lang, setLang, isHindi, t } = useLang();
  const pt = t.portal;

  const [data, setData] = useState(() => loadPlatformData());
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [activeCaseId, setActiveCaseId] = useState(null);
  const [activeLeadOnly, setActiveLeadOnly] = useState(null);
  const [customDocLabel, setCustomDocLabel] = useState('');
  const [customDocFile, setCustomDocFile] = useState('');
  const [uploadNotice, setUploadNotice] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [verifiedCode, setVerifiedCode] = useState('');

  // PWA install state (unlocked ONLY for admin-accepted cases with portalAppEnabled !== false)
  const [installPrompt, setInstallPrompt] = useState(() =>
    typeof window !== 'undefined' ? window.__akyInstallPrompt || null : null
  );
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.navigator?.standalone === true
    );
  });
  const [showIosGuide, setShowIosGuide] = useState(false);
  const isIOS = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  }, []);

  // Handle short #p=AKY-XXXX link (pre-fills Case Ref) OR legacy #p=<token> / #portal?invite=<token>
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rawHash = (window.location.hash || '').replace(/^#\/?/, '');
    let token = '';
    if (rawHash.startsWith('p=')) {
      token = decodeURIComponent(rawHash.slice(2));
    } else {
      const qIdx = rawHash.indexOf('?');
      if (qIdx !== -1) {
        const params = new URLSearchParams(rawHash.slice(qIdx + 1));
        token = params.get('invite') || '';
      }
    }
    if (!token) return;

    // Short case ID format (e.g. #p=AKY-1024)
    if (/^AKY-[A-Z0-9-]+$/i.test(token.trim())) {
      setIdentifier(token.trim().toUpperCase());
      try {
        window.history.replaceState(null, '', `${window.location.pathname}#portal`);
      } catch {
        /* ignore */
      }
      return;
    }

    const invited = decodeClientInviteToken(token);
    if (invited) {
      const next = upsertInvitedCase(loadPlatformData(), invited);
      setData(next);
      setActiveCaseId(invited.id);
      setActiveLeadOnly(null);
      try {
        window.history.replaceState(null, '', `${window.location.pathname}#portal`);
      } catch {
        /* ignore */
      }
    }
  }, []);

  // Refresh data if localStorage changed in another tab + listen for PWA install readiness
  useEffect(() => {
    const onStorage = () => setData(loadPlatformData());
    const onInstallReady = () => setInstallPrompt(window.__akyInstallPrompt || null);
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('aky-install-available', onInstallReady);
    window.addEventListener('aky-app-installed', onInstalled);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('aky-install-available', onInstallReady);
      window.removeEventListener('aky-app-installed', onInstalled);
    };
  }, []);

  const activeCase = useMemo(
    () => (activeCaseId ? data.cases.find((c) => c.id === activeCaseId) || null : null),
    [data.cases, activeCaseId]
  );

  // Only allow Client App installation once Advocate Ashok has accepted/added the case AND enabled portal app access
  const canInstallClientApp = Boolean(activeCase && activeCase.portalAppEnabled !== false);

  // Dynamically switch manifest to Client Case Tracker manifest ONLY when permitted
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const link = document.querySelector('link[rel="manifest"]');
    if (!link) return;
    if (canInstallClientApp) {
      link.setAttribute('href', '/manifest-client.webmanifest');
    } else {
      link.setAttribute('href', '/manifest.webmanifest');
    }
    return () => {
      link.setAttribute('href', '/manifest.webmanifest');
    };
  }, [canInstallClientApp]);

  const handleInstallClientApp = async () => {
    if (!canInstallClientApp) return;
    if (installPrompt) {
      try {
        installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setIsInstalled(true);
          setInstallPrompt(null);
        }
      } catch {
        setShowIosGuide(true);
      }
    } else {
      setShowIosGuide((v) => !v);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setError('');
    const query = identifier.trim();
    const cleanOtp = otp.replace(/\D/g, '');

    if (!query) {
      setError(
        isHindi
          ? 'कृपया केस रेफ़रेंस नंबर या 10 अंकों का मोबाइल नंबर दर्ज करें।'
          : 'Please enter your Case Reference ID or 10-digit mobile number.'
      );
      return;
    }

    if (cleanOtp.length !== 4) {
      setError(
        isHindi
          ? 'कृपया अपने पंजीकृत मोबाइल नंबर के अंतिम 4 अंक दर्ज करें।'
          : 'Please enter the last 4 digits of your registered mobile number.'
      );
      return;
    }

    setLookingUp(true);
    const cloud = await lookupPortalCloud(query, cleanOtp);
    setLookingUp(false);

    if (cloud.ok && cloud.type === 'case' && cloud.record) {
      const next = upsertInvitedCase(loadPlatformData(), cloud.record);
      setData(next);
      setActiveCaseId(cloud.record.id);
      setActiveLeadOnly(null);
      setVerifiedCode(cleanOtp);
      return;
    }

    if (cloud.ok && cloud.type === 'lead' && cloud.record) {
      setActiveCaseId(null);
      setActiveLeadOnly(cloud.record);
      setVerifiedCode(cleanOtp);
      return;
    }

    if (cloud.error === 'code_mismatch') {
      setError(
        isHindi
          ? 'अंतिम 4 अंक मेल नहीं खाते। कृपया पंजीकृत मोबाइल के अंतिम 4 अंक दर्ज करें।'
          : 'Access code does not match. Enter the last 4 digits of your registered mobile number.'
      );
      return;
    }

    // Fallback to local offline device cache (works offline in courtrooms or localhost)
    const fresh = loadPlatformData();
    setData(fresh);

    const matchedCase = findClientCase(fresh, query);
    if (matchedCase) {
      const regLast4 = String(matchedCase.phone || '').replace(/\D/g, '').slice(-4);
      if (regLast4 && cleanOtp !== regLast4) {
        setError(
          isHindi
            ? 'अंतिम 4 अंक मेल नहीं खाते। कृपया पंजीकृत मोबाइल के अंतिम 4 अंक दर्ज करें।'
            : 'Access code does not match. Enter the last 4 digits of your registered mobile number.'
        );
        return;
      }
      setActiveCaseId(matchedCase.id);
      setActiveLeadOnly(null);
      setVerifiedCode(cleanOtp);
      return;
    }

    const upper = query.toUpperCase();
    const digits = query.replace(/\D/g, '').slice(-10);
    const matchedLead = (fresh.leads || []).find(
      (l) => l.id.toUpperCase() === upper || (digits.length === 10 && String(l.phone).endsWith(digits))
    );
    if (matchedLead) {
      const regLast4 = String(matchedLead.phone || '').replace(/\D/g, '').slice(-4);
      if (regLast4 && cleanOtp !== regLast4) {
        setError(
          isHindi
            ? 'अंतिम 4 अंक मेल नहीं खाते। कृपया पंजीकृत मोबाइल के अंतिम 4 अंक दर्ज करें।'
            : 'Access code does not match. Enter the last 4 digits of your registered mobile number.'
        );
        return;
      }
      setActiveCaseId(null);
      setActiveLeadOnly(matchedLead);
      setVerifiedCode(cleanOtp);
      return;
    }

    setError(pt.notFound);
  };

  const handleFileAttach = async (docId, fileObj) => {
    if (!activeCase || !fileObj) return;
    const next = uploadClientDocMetadata(data, activeCase.id, docId, fileObj.name);
    setData(next);
    const code = verifiedCode || String(activeCase.phone || '').replace(/\D/g, '').slice(-4);
    if (code.length === 4) {
      uploadPortalDocCloud({ caseId: activeCase.id, code, docId, fileName: fileObj.name });
    }
    setUploadNotice(
      isHindi
        ? `"${fileObj.name}" दस्तावेज़ सूची में दर्ज हो गया।`
        : `"${fileObj.name}" recorded in your document vault.`
    );
    setTimeout(() => setUploadNotice(''), 3500);
  };

  const handleCustomDocAdd = async (e) => {
    e.preventDefault();
    if (!activeCase || !customDocFile.trim()) return;
    const cleanFile = customDocFile.trim();
    const cleanLabel = customDocLabel.trim();
    const next = uploadClientDocMetadata(data, activeCase.id, null, cleanFile, cleanLabel);
    setData(next);
    const code = verifiedCode || String(activeCase.phone || '').replace(/\D/g, '').slice(-4);
    if (code.length === 4) {
      uploadPortalDocCloud({
        caseId: activeCase.id,
        code,
        docId: null,
        fileName: cleanFile,
        customLabel: cleanLabel,
      });
    }
    setCustomDocLabel('');
    setCustomDocFile('');
    setUploadNotice(
      isHindi ? 'अतिरिक्त दस्तावेज़ दर्ज किया गया।' : 'Additional document recorded in your vault.'
    );
    setTimeout(() => setUploadNotice(''), 3500);
  };

  const stageIndex = activeCase
    ? Math.max(0, CASE_STAGES.indexOf(activeCase.stage))
    : 0;

  const statusBadge = (status) => {
    if (status === 'verified') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          {pt.statusVerified}
        </span>
      );
    }
    if (status === 'uploaded') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-amber-50 text-amber-800 ring-1 ring-amber-200">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          {pt.statusUploaded}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-paper-soft text-ink-muted ring-1 ring-black/10">
        {pt.statusPending}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Top minimal navigation bar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-paper-line">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-[14px] font-medium text-ink-soft hover:text-ink transition"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{pt.backToSite}</span>
          </button>

          <div className="flex items-center gap-2.5">
            {canInstallClientApp && !isInstalled && (
              <button
                type="button"
                onClick={handleInstallClientApp}
                className="inline-flex items-center gap-1.5 rounded-full bg-night text-white hover:bg-black px-3 py-1.5 text-[12px] font-medium transition shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
                <span>{isHindi ? 'ऐप डाउनलोड' : 'Install App'}</span>
              </button>
            )}
            <span className="hidden sm:inline text-[13px] font-medium text-ink-muted">
              {LAWYER.short} · {LAWYER.chamber}
            </span>
            <div
              className="inline-flex rounded-full bg-paper-soft p-0.5 ring-1 ring-black/5 text-[12px] font-medium"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-full transition ${
                  lang === 'en' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`px-2.5 py-1 rounded-full transition ${
                  lang === 'hi' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        {!activeCase && !activeLeadOnly ? (
          <div className="max-w-md mx-auto rise">
            <div className="text-center">
              <p className="eyebrow">{pt.eyebrow}</p>
              <h1 className="text-[32px] sm:text-[42px] font-semibold tracking-tightest leading-[1.1] mt-2 text-ink">
                {pt.title}
              </h1>
              <p className="mt-3 text-[15.5px] text-ink-muted leading-relaxed">
                {pt.subtitle}
              </p>
            </div>

            <form
              onSubmit={handleLookup}
              noValidate
              className="mt-8 rounded-[28px] bg-white p-6 sm:p-8 ring-1 ring-black/10 shadow-[0_24px_60px_-28px_rgba(11,11,13,0.18)] space-y-4"
            >
              <div>
                <label
                  htmlFor="portal-ref"
                  className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
                >
                  {pt.refLabel}
                </label>
                <input
                  id="portal-ref"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={pt.refPlaceholder}
                  className="field"
                  autoComplete="off"
                />
              </div>

              <div>
                <label
                  htmlFor="portal-otp"
                  className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
                >
                  {isHindi ? 'पंजीकृत मोबाइल के अंतिम 4 अंक' : 'Last 4 Digits of Registered Mobile'}
                </label>
                <input
                  id="portal-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="field font-mono tracking-[0.25em]"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-[13.5px] font-medium text-red-700 bg-red-50 rounded-2xl px-4 py-3 text-center"
                >
                  {error}
                </p>
              )}

              <button type="submit" disabled={lookingUp} className="btn-primary w-full py-3.5 disabled:opacity-60">
                <Lock className="w-4 h-4" aria-hidden="true" />
                {lookingUp ? (isHindi ? 'खोज रहे हैं...' : 'Checking Cloud...') : pt.lookupBtn}
              </button>
            </form>

            <p className="mt-6 text-center text-[12px] text-ink-faint flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
              {isHindi
                ? 'आपका केस विवरण केवल आपके संदर्भ और चैंबर 415 तक सीमित है।'
                : 'Private client view · Chamber No. 415, District Court Rewari'}
            </p>
          </div>
        ) : activeLeadOnly ? (
          <div className="max-w-xl mx-auto rise space-y-6">
            <div className="rounded-[28px] overflow-hidden ring-1 ring-black/10 bg-white shadow-[0_24px_60px_-28px_rgba(11,11,13,0.18)]">
              <div className="bg-night text-white px-6 py-6 sm:px-8 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-gold-light font-semibold">
                    {isHindi ? 'परामर्श बुकिंग पंजीकृत' : 'Consultation Request Registered'}
                  </p>
                  <h1 className="text-[24px] font-semibold mt-1">{activeLeadOnly.practiceArea}</h1>
                  <p className="text-[13.5px] text-white/70 mt-1">{activeLeadOnly.clientName}</p>
                </div>
                <span className="font-mono text-[13px] px-3 py-1 rounded-full bg-white/10 text-gold-light">
                  {activeLeadOnly.id}
                </span>
              </div>
              <div className="p-6 sm:p-8 space-y-4 text-[14.5px]">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[12px] text-ink-faint">{pt.nextHearing}</p>
                    <p className="font-medium mt-0.5">
                      {formatDisplayDate(activeLeadOnly.date)} · {activeLeadOnly.slotLabel}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-ink-faint">
                      {isHindi ? 'स्थिति' : 'Status'}
                    </p>
                    <p className="font-medium mt-0.5 text-gold">
                      {isHindi ? 'चैंबर समीक्षा के लिए दर्ज' : 'Logged for Chamber Review'}
                    </p>
                  </div>
                </div>
                <p className="text-[13.5px] text-ink-muted bg-paper-soft rounded-2xl p-4">
                  {isHindi
                    ? 'आपका परामर्श अनुरोध दर्ज हो चुका है। एडवोकेट अशोक कुमार यादव द्वारा केस स्वीकार किए जाने के बाद सभी तारीख़ें, दस्तावेज़ सूची और क्लाइंट ऐप डाउनलोड यहीं अनलॉक हो जाएगा।'
                    : 'Your consultation request is recorded. Once Advocate Ashok Kumar Yadav accepts and registers your court file at Chamber 415, full hearing dates, document checklists, and Client App download will unlock here.'}
                </p>
              </div>
            </div>
            <div className="text-center">
              <button
                type="button"
                onClick={() => setActiveLeadOnly(null)}
                className="btn-ghost"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" /> {pt.signOut}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-8 rise">
            {/* Approved Client App Install Banner (ONLY shown when case is accepted & Admin granted permission) */}
            {canInstallClientApp && !isInstalled && (
              <div className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-gold/35 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-[13.5px]">
                  <p className="font-semibold text-ink flex items-center gap-2">
                    <Download className="w-4 h-4 text-gold shrink-0" aria-hidden="true" />
                    {isHindi
                      ? 'आपका केस स्वीकृत है — क्लाइंट केस ट्रैकर ऐप इंस्टॉल करें'
                      : 'Case Accepted — Install Your Private Client App'}
                  </p>
                  <p className="text-ink-muted text-[12.5px] mt-0.5">
                    {isHindi
                      ? 'अपनी पेशी की तारीख़ें और दस्तावेज़ सीधे फोन होम स्क्रीन से देखें (ऑफ़लाइन भी उपलब्ध)।'
                      : 'Check hearing dates, court room, and document checklist directly from your phone home screen.'}
                  </p>
                  {showIosGuide && (
                    <p className="mt-2 text-[12px] text-ink-soft bg-paper-soft rounded-xl px-3 py-2">
                      {isIOS
                        ? 'iPhone / Safari: Tap the Share button (bottom bar) → Add to Home Screen → Add.'
                        : 'Chrome / Edge: Tap the ⋮ menu (or address bar install icon) → Install app / Add to Home screen.'}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleInstallClientApp}
                  className="btn-primary py-2.5 px-4 text-[13px] shrink-0"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {isHindi ? 'ऐप इंस्टॉल करें' : 'Install Client App'}
                </button>
              </div>
            )}

            {/* Case Summary Obsidian Header */}
            <section className="rounded-[28px] bg-night text-white p-6 sm:p-8 shadow-[0_24px_60px_-24px_rgba(11,11,13,0.35)]">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold px-3 py-1 rounded-full bg-gold-light/15 text-gold-light ring-1 ring-gold-light/30">
                      {activeCase.id}
                    </span>
                    <span className="text-[12px] text-white/70">{activeCase.practiceArea}</span>
                  </div>
                  <h1 className="text-[24px] sm:text-[32px] font-semibold tracking-tight mt-3 leading-tight">
                    {activeCase.title}
                  </h1>
                  <p className="text-[14px] text-white/75 mt-1.5 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-gold-light shrink-0" aria-hidden="true" />
                    <span>
                      {activeCase.clientName}
                      {activeCase.opposingParty ? ` vs. ${activeCase.opposingParty}` : ''}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveCaseId(null);
                    setIdentifier('');
                    setOtp('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 px-3.5 py-2 text-[12.5px] font-medium text-white transition"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  {pt.signOut}
                </button>
              </div>

              <dl className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13.5px]">
                <div>
                  <dt className="text-white/55 text-[11.5px] uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
                    {pt.nextHearing}
                  </dt>
                  <dd className="mt-1 font-semibold text-gold-light text-[15px]">
                    {activeCase.nextHearingDate
                      ? formatDisplayDate(activeCase.nextHearingDate)
                      : 'TBD'}
                  </dd>
                </div>
                <div>
                  <dt className="text-white/55 text-[11.5px] uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
                    {pt.courtRoom}
                  </dt>
                  <dd className="mt-1 font-medium text-white">
                    {activeCase.courtName}
                    {activeCase.courtRoom ? (
                      <span className="block text-[12px] text-white/65 mt-0.5">
                        {activeCase.courtRoom}
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-white/55 text-[11.5px] uppercase tracking-wider flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
                    CNR / {isHindi ? 'विपक्षी अधिवक्ता' : 'Opposing Counsel'}
                  </dt>
                  <dd className="mt-1 font-mono text-[13px] text-white">
                    {activeCase.cnrNumber || 'Pending Filing'}
                    {activeCase.opposingCounsel ? (
                      <span className="block font-sans text-[12px] text-white/65 mt-0.5">
                        {activeCase.opposingCounsel}
                      </span>
                    ) : null}
                  </dd>
                </div>
              </dl>

              {activeCase.latestClientNote && (
                <div className="mt-5 rounded-2xl bg-white/[0.06] ring-1 ring-white/10 px-4 py-3.5">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-gold-light font-semibold">
                    {pt.stageNotes}
                  </p>
                  <p className="text-[14px] text-white/90 mt-1 leading-relaxed">
                    {activeCase.latestClientNote}
                  </p>
                </div>
              )}
            </section>

            {/* Live Case & Hearing Timeline */}
            <section className="rounded-[28px] bg-white p-6 sm:p-8 ring-1 ring-black/10">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[20px] font-semibold tracking-tight text-ink">
                  {pt.timelineTitle}
                </h2>
                <span className="text-[12.5px] font-medium text-gold bg-gold-soft px-3 py-1 rounded-full">
                  {activeCase.stage}
                </span>
              </div>

              {/* 6-Stage Milestone Bar */}
              <ol className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {CASE_STAGES.map((stageLabel, idx) => {
                  const done = idx < stageIndex;
                  const current = idx === stageIndex;
                  return (
                    <li
                      key={stageLabel}
                      className={`rounded-2xl p-3.5 border transition ${
                        current
                          ? 'bg-night text-white border-night'
                          : done
                          ? 'bg-gold-soft/60 text-ink border-gold/30'
                          : 'bg-paper-soft text-ink-muted border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                            current
                              ? 'bg-gold-light text-night'
                              : done
                              ? 'bg-gold text-white'
                              : 'bg-black/10 text-ink-muted'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="text-[13px] font-medium leading-snug">{stageLabel}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* Hearing History */}
              {(activeCase.hearings || []).length > 0 && (
                <div className="mt-8 pt-6 border-t border-paper-line">
                  <h3 className="text-[14px] font-semibold text-ink-soft mb-4">
                    {isHindi ? 'पेशी व कार्यवाही विवरण' : 'Hearing & Proceedings Log'}
                  </h3>
                  <div className="space-y-4">
                    {[...activeCase.hearings].reverse().map((hr) => (
                      <div
                        key={hr.id}
                        className="rounded-2xl bg-paper-soft px-4 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[13.5px] font-semibold text-ink">
                              {formatDisplayDate(hr.date)}
                            </span>
                            <span className="text-[11.5px] font-medium text-gold bg-white px-2.5 py-0.5 rounded-full ring-1 ring-black/5">
                              {hr.stage}
                            </span>
                          </div>
                          {hr.courtRoom && (
                            <p className="text-[12.5px] text-ink-muted mt-1">{hr.courtRoom}</p>
                          )}
                          {hr.notes && (
                            <p className="text-[13.5px] text-ink-soft mt-1.5 leading-relaxed">
                              {hr.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Document Vault & Checklist */}
            <section className="rounded-[28px] bg-white p-6 sm:p-8 ring-1 ring-black/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-tight text-ink">
                    {pt.docsTitle}
                  </h2>
                  <p className="text-[13px] text-ink-muted mt-0.5">
                    {isHindi
                      ? 'फ़ाइल चुनकर दस्तावेज़ अपलोड स्थिति दर्ज करें।'
                      : 'Attach or record your case papers for Chamber 415 verification.'}
                  </p>
                </div>
                <FileText className="w-5 h-5 text-gold" aria-hidden="true" />
              </div>

              {uploadNotice && (
                <p
                  role="status"
                  className="mt-4 rounded-2xl bg-emerald-50 text-emerald-800 px-4 py-2.5 text-[13px] font-medium"
                >
                  {uploadNotice}
                </p>
              )}

              <ul className="mt-5 divide-y divide-paper-line">
                {(activeCase.documents || []).map((doc) => (
                  <li
                    key={doc.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-[15px] font-medium text-ink">{doc.label}</p>
                      {doc.fileName ? (
                        <p className="text-[12.5px] text-ink-muted font-mono mt-0.5">
                          {doc.fileName}
                          {doc.uploadedAt ? ` · ${doc.uploadedAt}` : ''}
                        </p>
                      ) : (
                        <p className="text-[12.5px] text-ink-faint mt-0.5">
                          {isHindi ? 'अभी अपलोड नहीं किया गया' : 'Not uploaded yet'}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {statusBadge(doc.status)}
                      {doc.status !== 'verified' && (
                        <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-paper-soft hover:bg-black/[0.06] px-3.5 py-1.5 text-[12.5px] font-medium text-ink transition">
                          <Upload className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                          <span>{pt.uploadDoc}</span>
                          <input
                            type="file"
                            className="sr-only"
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleFileAttach(doc.id, f);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              {/* Add extra document metadata */}
              <form
                onSubmit={handleCustomDocAdd}
                className="mt-6 pt-5 border-t border-paper-line grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5"
              >
                <input
                  value={customDocLabel}
                  onChange={(e) => setCustomDocLabel(e.target.value)}
                  placeholder={isHindi ? 'दस्तावेज़ का नाम (जैसे नोटिस)' : 'Document label (e.g. Legal Notice)'}
                  className="field py-2.5 text-[14px]"
                />
                <input
                  value={customDocFile}
                  onChange={(e) => setCustomDocFile(e.target.value)}
                  placeholder={isHindi ? 'फ़ाइल का नाम (जैसे notice.pdf)' : 'Filename (e.g. notice_copy.pdf)'}
                  className="field py-2.5 text-[14px]"
                />
                <button
                  type="submit"
                  className="btn-primary py-2.5 px-4 text-[13.5px] whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  {isHindi ? 'जोड़ें' : 'Add'}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
