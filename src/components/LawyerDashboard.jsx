import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Lock,
  ShieldAlert,
  CheckCircle2,
  Briefcase,
  Send,
  Copy,
  Check,
  Smartphone,
  FileCheck,
  CalendarPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useLang } from '../context/LangContext';
import { LAWYER } from '../data/legalData';
import { formatDisplayDate } from '../utils/bookingHelpers';
import {
  ADMIN_PIN,
  CASE_STAGES,
  URGENCY_OPTIONS,
  loadPlatformData,
  convertLeadToCase,
  declineLead,
  updateCaseStage,
  addCaseHearing,
  verifyDocument,
  generateUpiFeeLink,
} from '../services/platformStore';
import {
  buildCaseUpdateMessage,
  buildClientWhatsAppUrl,
  buildConflictDeclineMessage,
} from '../lib/notifications';

const PIN_SESSION_KEY = 'aky_admin_unlocked';

export default function LawyerDashboard({ onBack }) {
  const { lang, setLang, isHindi, t } = useLang();
  const at = t.admin;

  const [unlocked, setUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(PIN_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [data, setData] = useState(() => loadPlatformData());
  const [activeTab, setActiveTab] = useState('leads');
  const [selectedCaseId, setSelectedCaseId] = useState(() => loadPlatformData().cases[0]?.id || '');

  // Case updater form state
  const [stageVal, setStageVal] = useState('');
  const [hearingDateVal, setHearingDateVal] = useState('');
  const [courtRoomVal, setCourtRoomVal] = useState('');
  const [cnrVal, setCnrVal] = useState('');
  const [noteVal, setNoteVal] = useState('');
  const [toast, setToast] = useState('');

  // UPI Fee link generator state
  const [feeCaseId, setFeeCaseId] = useState('');
  const [feeClientName, setFeeClientName] = useState('');
  const [feePhone, setFeePhone] = useState('');
  const [feePurpose, setFeePurpose] = useState('Stage Consultation / Drafting Fee');
  const [feeAmount, setFeeAmount] = useState('2500');
  const [generatedFee, setGeneratedFee] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    const onStorage = () => setData(loadPlatformData());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const selectedCase = useMemo(
    () => data.cases.find((c) => c.id === selectedCaseId) || data.cases[0] || null,
    [data.cases, selectedCaseId]
  );

  useEffect(() => {
    if (!selectedCase) return;
    setStageVal(selectedCase.stage || CASE_STAGES[0]);
    setHearingDateVal(selectedCase.nextHearingDate || '');
    setCourtRoomVal(selectedCase.courtRoom || '');
    setCnrVal(selectedCase.cnrNumber || '');
    setNoteVal(selectedCase.latestClientNote || '');
  }, [selectedCase?.id, selectedCase?.stage, selectedCase?.nextHearingDate]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const copyText = async (key, text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      /* ignore */
    }
  };

  const handleUnlock = (e) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setUnlocked(true);
      setPinError('');
      try {
        sessionStorage.setItem(PIN_SESSION_KEY, 'true');
      } catch {
        /* ignore */
      }
      setData(loadPlatformData());
    } else {
      setPinError(isHindi ? 'गलत पिन। कृपया पुनः प्रयास करें।' : 'Incorrect Chamber PIN.');
    }
  };

  const handleLock = () => {
    setUnlocked(false);
    setPinInput('');
    try {
      sessionStorage.removeItem(PIN_SESSION_KEY);
    } catch {
      /* ignore */
    }
  };

  const handleConvertLead = (leadId) => {
    const next = convertLeadToCase(data, leadId);
    setData(next);
    setSelectedCaseId(leadId);
    setActiveTab('cases');
    showToast(isHindi ? 'लीड सक्रिय केस में बदल दी गई।' : `Lead ${leadId} converted to active case.`);
  };

  const handleDeclineLead = (leadId) => {
    const next = declineLead(data, leadId);
    setData(next);
    showToast(isHindi ? 'लीड अस्वीकृत चिह्नित की गई।' : `Lead ${leadId} marked declined.`);
  };

  const handleSaveCaseUpdate = (e) => {
    e.preventDefault();
    if (!selectedCase) return;
    const next = updateCaseStage(data, selectedCase.id, {
      stage: stageVal,
      nextHearingDate: hearingDateVal,
      courtRoom: courtRoomVal,
      cnrNumber: cnrVal,
      latestClientNote: noteVal,
    });
    setData(next);
    showToast(isHindi ? 'केस अपडेट सेव हो गया।' : 'Case stage & hearing details updated.');
  };

  const handleAddHearingLog = () => {
    if (!selectedCase || !hearingDateVal) return;
    const next = addCaseHearing(data, selectedCase.id, {
      date: hearingDateVal,
      courtRoom: courtRoomVal || selectedCase.courtName,
      stage: stageVal || selectedCase.stage,
      notes: noteVal || 'Next date fixed.',
    });
    setData(next);
    showToast(isHindi ? 'नई पेशी तारीख़ जोड़ी गई।' : 'Hearing entry added to timeline.');
  };

  const handleVerifyDoc = (docId, nextStatus) => {
    if (!selectedCase) return;
    const next = verifyDocument(data, selectedCase.id, docId, nextStatus);
    setData(next);
    showToast(nextStatus === 'verified' ? 'Document verified.' : 'Document marked pending.');
  };

  const handleSelectFeeCase = (caseId) => {
    setFeeCaseId(caseId);
    const found = data.cases.find((c) => c.id === caseId);
    if (found) {
      setFeeClientName(found.clientName);
      setFeePhone(found.phone);
    }
  };

  const handleGenerateUpi = (e) => {
    e.preventDefault();
    const res = generateUpiFeeLink({
      amount: feeAmount,
      note: feePurpose.trim() || 'Legal Consultation Fee',
      caseId: feeCaseId,
      clientName: feeClientName.trim(),
    });
    setGeneratedFee(res);
  };

  const stats = useMemo(() => {
    const activeLeads = data.leads.filter((l) => l.status === 'new' || l.status === 'conflict_flagged');
    const conflicts = data.leads.filter((l) => l.status === 'conflict_flagged');
    const pendingDocs = data.cases.reduce(
      (sum, c) => sum + (c.documents || []).filter((d) => d.status === 'uploaded').length,
      0
    );
    return {
      leads: activeLeads.length,
      conflicts: conflicts.length,
      cases: data.cases.length,
      docsToVerify: pendingDocs,
    };
  }, [data]);

  const urgencyBadge = (urgencyId) => {
    const opt = URGENCY_OPTIONS.find((u) => u.id === urgencyId) || URGENCY_OPTIONS[0];
    if (urgencyId === 'urgent') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 ring-1 ring-red-200">
          {isHindi ? opt.labelHi : opt.label}
        </span>
      );
    }
    if (urgencyId === 'summons') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 ring-1 ring-amber-200">
          {isHindi ? opt.labelHi : opt.label}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-paper-soft text-ink-muted ring-1 ring-black/10">
        {isHindi ? opt.labelHi : opt.label}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-paper-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-[14px] font-medium text-ink-soft hover:text-ink transition"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{at.backToSite}</span>
          </button>

          <div className="flex items-center gap-2.5">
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

            {unlocked && (
              <button
                type="button"
                onClick={handleLock}
                className="inline-flex items-center gap-1.5 rounded-full bg-paper-soft hover:bg-black/[0.06] px-3 py-1.5 text-[12.5px] font-medium text-ink transition"
              >
                <Lock className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                {at.lockBtn}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
        {!unlocked ? (
          <div className="max-w-sm mx-auto rise">
            <div className="text-center">
              <p className="eyebrow">{at.eyebrow}</p>
              <h1 className="text-[32px] font-semibold tracking-tightest mt-2 text-ink">
                {at.title}
              </h1>
              <p className="mt-2 text-[14.5px] text-ink-muted">
                {LAWYER.name} · {LAWYER.chamber}
              </p>
            </div>

            <form
              onSubmit={handleUnlock}
              className="mt-8 rounded-[28px] bg-white p-6 sm:p-7 ring-1 ring-black/10 shadow-[0_24px_60px_-28px_rgba(11,11,13,0.18)] space-y-4"
            >
              <div>
                <label
                  htmlFor="admin-pin"
                  className="block text-[12.5px] font-medium text-ink-soft mb-1.5 ml-1"
                >
                  {at.pinLabel}
                </label>
                <input
                  id="admin-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••"
                  className="field text-center font-mono text-[20px] tracking-[0.4em]"
                  autoFocus
                />
              </div>

              {pinError && (
                <p role="alert" className="text-[13px] font-medium text-red-700 text-center">
                  {pinError}
                </p>
              )}

              <button type="submit" className="btn-primary w-full py-3.5">
                <Lock className="w-4 h-4" aria-hidden="true" />
                {at.unlockBtn}
              </button>

              <p className="text-center text-[12px] text-ink-faint">
                Local preview PIN: <span className="font-mono font-semibold text-ink-soft">4150</span>
              </p>
            </form>
          </div>
        ) : (
          <div className="space-y-8 rise">
            {/* Title + Stats */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="eyebrow">{at.eyebrow}</p>
                <h1 className="text-[30px] sm:text-[38px] font-semibold tracking-tightest mt-1 text-ink">
                  {at.title}
                </h1>
              </div>

              {toast && (
                <div
                  role="status"
                  className="inline-flex items-center gap-2 rounded-full bg-night text-white px-4 py-2 text-[13px] font-medium shadow-md"
                >
                  <CheckCircle2 className="w-4 h-4 text-gold-light" aria-hidden="true" />
                  {toast}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: isHindi ? 'नई पूछताछ' : 'Open Leads', value: stats.leads, tone: 'text-ink' },
                {
                  label: at.conflictAlert,
                  value: stats.conflicts,
                  tone: stats.conflicts > 0 ? 'text-red-700' : 'text-ink',
                },
                { label: at.casesTab, value: stats.cases, tone: 'text-gold' },
                { label: isHindi ? 'सत्यापन हेतु दस्तावेज़' : 'Docs to Verify', value: stats.docsToVerify, tone: 'text-ink' },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl bg-white p-4 ring-1 ring-black/8"
                >
                  <p className="text-[12px] text-ink-muted">{kpi.label}</p>
                  <p className={`text-[26px] font-semibold tracking-tight mt-1 ${kpi.tone}`}>
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Tab Bar */}
            <div
              className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-paper-soft"
              role="tablist"
            >
              {[
                { id: 'leads', label: at.leadsTab, icon: Users },
                { id: 'cases', label: at.casesTab, icon: Briefcase },
                { id: 'fees', label: at.feeTab, icon: Smartphone },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13.5px] font-medium transition ${
                      active
                        ? 'bg-white text-ink shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-gold" aria-hidden="true" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: Lead & Conflict Queue */}
            {activeTab === 'leads' && (
              <section className="space-y-4">
                {data.leads.map((lead) => {
                  const hasConflict = Boolean(lead.conflictMatch);
                  const declineMsg = buildConflictDeclineMessage(lead);
                  return (
                    <article
                      key={lead.id}
                      className={`rounded-[24px] bg-white p-5 sm:p-6 ring-1 transition ${
                        hasConflict
                          ? 'ring-red-300 shadow-[0_12px_32px_-16px_rgba(185,28,28,0.2)]'
                          : 'ring-black/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[12px] font-semibold text-gold bg-gold-soft px-2.5 py-0.5 rounded-full">
                              {lead.id}
                            </span>
                            {urgencyBadge(lead.urgency)}
                            <span className="text-[12px] text-ink-muted">
                              {lead.mode === 'phone' ? `Phone · ${lead.fee}` : 'Chamber · Free'}
                            </span>
                            {lead.status === 'converted' && (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800">
                                Converted
                              </span>
                            )}
                            {lead.status === 'declined' && (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-black/5 text-ink-muted">
                                Declined
                              </span>
                            )}
                          </div>
                          <h2 className="text-[18px] font-semibold text-ink mt-2">
                            {lead.clientName}{' '}
                            <span className="text-[14px] font-normal text-ink-muted">
                              · {lead.practiceArea} ({lead.city})
                            </span>
                          </h2>
                          <p className="text-[13px] text-ink-muted mt-0.5">
                            {formatDisplayDate(lead.date)} · {lead.slotLabel} · Mobile:{' '}
                            <span className="font-mono">+91 {lead.phone}</span>
                            {lead.utr && lead.utr !== 'N/A' ? ` · UTR: ${lead.utr}` : ''}
                          </p>
                        </div>
                      </div>

                      {lead.opposingParty && (
                        <p className="mt-3 text-[13.5px] text-ink-soft">
                          <span className="font-medium text-ink">Opposing Party:</span>{' '}
                          {lead.opposingParty}
                        </p>
                      )}

                      {lead.summary && (
                        <p className="mt-2 text-[13.5px] text-ink-muted leading-relaxed">
                          {lead.summary}
                        </p>
                      )}

                      {hasConflict && (
                        <div className="mt-4 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 flex items-start gap-3">
                          <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                          <div className="text-[13px] text-red-900">
                            <p className="font-semibold">
                              {at.conflictAlert}: Matched &ldquo;{lead.conflictMatch.matchedParty}&rdquo; in Case{' '}
                              <span className="font-mono">{lead.conflictMatch.caseId}</span>
                            </p>
                            <p className="text-red-800/85 mt-0.5">
                              {lead.conflictMatch.reason} ({lead.conflictMatch.caseTitle}). Screen carefully before advising.
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="mt-5 flex flex-wrap items-center gap-2.5">
                        {lead.status !== 'converted' && (
                          <button
                            type="button"
                            onClick={() => handleConvertLead(lead.id)}
                            className="btn-primary py-2 px-4 text-[13px]"
                          >
                            <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                            {at.convertBtn}
                          </button>
                        )}
                        {lead.status !== 'declined' && lead.status !== 'converted' && (
                          <button
                            type="button"
                            onClick={() => handleDeclineLead(lead.id)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-paper-soft hover:bg-black/[0.06] px-4 py-2 text-[13px] font-medium text-ink-soft transition"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            Decline
                          </button>
                        )}
                        {hasConflict && (
                          <a
                            href={buildClientWhatsAppUrl(lead.phone, declineMsg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-red-50 hover:bg-red-100 px-4 py-2 text-[13px] font-medium text-red-800 transition"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                            WhatsApp Conflict Decline
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </section>
            )}

            {/* TAB 2: Active Cases, 1-Click Hearing Updater & Document Verification */}
            {activeTab === 'cases' && selectedCase && (
              <section className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
                {/* Case selector sidebar */}
                <div className="space-y-2.5">
                  {data.cases.map((c) => {
                    const active = c.id === selectedCase.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCaseId(c.id)}
                        className={`w-full text-left rounded-2xl p-4 ring-1 transition ${
                          active
                            ? 'bg-night text-white ring-night'
                            : 'bg-white text-ink ring-black/10 hover:bg-paper-soft'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-mono text-[11.5px] font-semibold ${
                              active ? 'text-gold-light' : 'text-gold'
                            }`}
                          >
                            {c.id}
                          </span>
                          <span className={`text-[11px] ${active ? 'text-white/70' : 'text-ink-faint'}`}>
                            {c.stage}
                          </span>
                        </div>
                        <p className="text-[14.5px] font-semibold mt-1 line-clamp-1">{c.clientName}</p>
                        <p className={`text-[12.5px] mt-0.5 line-clamp-1 ${active ? 'text-white/75' : 'text-ink-muted'}`}>
                          {c.title}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Case Updater & Document Verification */}
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveCaseUpdate}
                    className="rounded-[24px] bg-white p-6 ring-1 ring-black/10 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[12px] text-gold font-semibold">
                          {selectedCase.id}
                        </span>
                        <h2 className="text-[20px] font-semibold text-ink">{selectedCase.title}</h2>
                        <p className="text-[13px] text-ink-muted">
                          Client: {selectedCase.clientName} (+91 {selectedCase.phone}) · Opposing:{' '}
                          {selectedCase.opposingParty}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="case-stage" className="block text-[12px] font-medium text-ink-soft mb-1">
                          Case Stage
                        </label>
                        <select
                          id="case-stage"
                          value={stageVal}
                          onChange={(e) => setStageVal(e.target.value)}
                          className="field py-2.5 text-[14.5px]"
                        >
                          {CASE_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="case-hearing" className="block text-[12px] font-medium text-ink-soft mb-1">
                          Next Hearing Date
                        </label>
                        <input
                          id="case-hearing"
                          type="date"
                          value={hearingDateVal}
                          onChange={(e) => setHearingDateVal(e.target.value)}
                          className="field py-2.5 text-[14.5px]"
                        />
                      </div>

                      <div>
                        <label htmlFor="case-room" className="block text-[12px] font-medium text-ink-soft mb-1">
                          Court Room / Bench
                        </label>
                        <input
                          id="case-room"
                          value={courtRoomVal}
                          onChange={(e) => setCourtRoomVal(e.target.value)}
                          className="field py-2.5 text-[14.5px]"
                        />
                      </div>

                      <div>
                        <label htmlFor="case-cnr" className="block text-[12px] font-medium text-ink-soft mb-1">
                          CNR Number
                        </label>
                        <input
                          id="case-cnr"
                          value={cnrVal}
                          onChange={(e) => setCnrVal(e.target.value)}
                          className="field py-2.5 text-[14.5px] font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="case-note" className="block text-[12px] font-medium text-ink-soft mb-1">
                        Client-Facing Update Note
                      </label>
                      <textarea
                        id="case-note"
                        rows={2}
                        value={noteVal}
                        onChange={(e) => setNoteVal(e.target.value)}
                        className="field py-2.5 text-[14.5px] resize-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button type="submit" className="btn-primary py-2.5 px-5 text-[13.5px]">
                        Save Update
                      </button>
                      <button
                        type="button"
                        onClick={handleAddHearingLog}
                        className="inline-flex items-center gap-1.5 rounded-full bg-paper-soft hover:bg-black/[0.06] px-4 py-2.5 text-[13.5px] font-medium text-ink transition"
                      >
                        <CalendarPlus className="w-4 h-4 text-gold" aria-hidden="true" />
                        Log Hearing Date
                      </button>
                      <a
                        href={buildClientWhatsAppUrl(
                          selectedCase.phone,
                          buildCaseUpdateMessage({
                            ...selectedCase,
                            stage: stageVal,
                            nextHearingDate: hearingDateVal,
                            courtRoom: courtRoomVal,
                            cnrNumber: cnrVal,
                            latestClientNote: noteVal,
                          })
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-gold py-2.5 px-4 text-[13.5px]"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        {at.whatsappBtn}
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            'wa-case',
                            buildCaseUpdateMessage({
                              ...selectedCase,
                              stage: stageVal,
                              nextHearingDate: hearingDateVal,
                              courtRoom: courtRoomVal,
                              cnrNumber: cnrVal,
                              latestClientNote: noteVal,
                            })
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-white ring-1 ring-black/10 px-3.5 py-2 text-[13px] font-medium text-ink-soft hover:text-ink transition"
                      >
                        {copiedKey === 'wa-case' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {copiedKey === 'wa-case' ? 'Copied' : 'Copy Message'}
                      </button>
                    </div>
                  </form>

                  {/* Document Verification */}
                  <div className="rounded-[24px] bg-white p-6 ring-1 ring-black/10">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <h3 className="text-[17px] font-semibold text-ink flex items-center gap-2">
                        <FileCheck className="w-4 h-4 text-gold" aria-hidden="true" />
                        Document Verification Checklist
                      </h3>
                    </div>

                    <ul className="divide-y divide-paper-line">
                      {(selectedCase.documents || []).map((doc) => (
                        <li
                          key={doc.id}
                          className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-[14.5px] font-medium text-ink">{doc.label}</p>
                            <p className="text-[12px] text-ink-muted font-mono">
                              {doc.fileName || 'Awaiting client upload'}
                              {doc.uploadedAt ? ` · ${doc.uploadedAt}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium ${
                                doc.status === 'verified'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : doc.status === 'uploaded'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-paper-soft text-ink-muted'
                              }`}
                            >
                              {doc.status}
                            </span>
                            {doc.status !== 'verified' ? (
                              <button
                                type="button"
                                onClick={() => handleVerifyDoc(doc.id, 'verified')}
                                className="rounded-full bg-night text-white px-3.5 py-1.5 text-[12px] font-medium hover:bg-black transition"
                              >
                                {at.verifyBtn}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleVerifyDoc(doc.id, 'pending')}
                                className="rounded-full bg-paper-soft text-ink-muted px-3 py-1.5 text-[12px] font-medium hover:text-ink transition"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* TAB 3: Digital UPI Fee Link Generator */}
            {activeTab === 'fees' && (
              <section className="max-w-2xl rounded-[24px] bg-white p-6 sm:p-8 ring-1 ring-black/10 space-y-5">
                <div>
                  <h2 className="text-[20px] font-semibold text-ink">
                    Digital UPI Fee Link Generator
                  </h2>
                  <p className="text-[13.5px] text-ink-muted mt-1">
                    Generates a 1-tap <span className="font-mono">upi://pay</span> link for{' '}
                    <span className="font-mono text-ink">{LAWYER.upiId}</span>.
                  </p>
                </div>

                <form onSubmit={handleGenerateUpi} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="fee-case" className="block text-[12px] font-medium text-ink-soft mb-1">
                        Link to Active Case (optional)
                      </label>
                      <select
                        id="fee-case"
                        value={feeCaseId}
                        onChange={(e) => handleSelectFeeCase(e.target.value)}
                        className="field py-2.5 text-[14.5px]"
                      >
                        <option value="">Custom / Walk-in Client</option>
                        {data.cases.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.id} — {c.clientName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="fee-client" className="block text-[12px] font-medium text-ink-soft mb-1">
                        Client Name
                      </label>
                      <input
                        id="fee-client"
                        value={feeClientName}
                        onChange={(e) => setFeeClientName(e.target.value)}
                        placeholder="e.g. Harish Yadav"
                        className="field py-2.5 text-[14.5px]"
                      />
                    </div>

                    <div>
                      <label htmlFor="fee-purpose" className="block text-[12px] font-medium text-ink-soft mb-1">
                        Stage / Fee Purpose
                      </label>
                      <input
                        id="fee-purpose"
                        value={feePurpose}
                        onChange={(e) => setFeePurpose(e.target.value)}
                        className="field py-2.5 text-[14.5px]"
                      />
                    </div>

                    <div>
                      <label htmlFor="fee-amount" className="block text-[12px] font-medium text-ink-soft mb-1">
                        Amount (₹ INR)
                      </label>
                      <input
                        id="fee-amount"
                        type="number"
                        min="1"
                        step="1"
                        value={feeAmount}
                        onChange={(e) => setFeeAmount(e.target.value)}
                        className="field py-2.5 text-[14.5px] font-mono"
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn-gold py-3 px-6 text-[14px]">
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                    {at.generateUpiBtn}
                  </button>
                </form>

                {generatedFee && (
                  <div className="rounded-2xl bg-paper-soft p-5 space-y-3 border border-paper-line">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-gold uppercase tracking-wider">
                        Ready to Share · ₹{generatedFee.amount}
                      </span>
                      <span className="font-mono text-[12px] text-ink-muted">
                        {generatedFee.upiId}
                      </span>
                    </div>

                    <p className="font-mono text-[12px] bg-white rounded-xl p-3 break-all ring-1 ring-black/5 text-ink-soft">
                      {generatedFee.uri}
                    </p>

                    <pre className="whitespace-pre-wrap font-sans text-[13px] bg-white rounded-xl p-3.5 ring-1 ring-black/5 text-ink leading-relaxed">
                      {generatedFee.message}
                    </pre>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => copyText('upi-link', generatedFee.uri)}
                        className="btn-primary py-2 px-4 text-[13px]"
                      >
                        {copiedKey === 'upi-link' ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {copiedKey === 'upi-link' ? 'Link Copied' : 'Copy UPI Link'}
                      </button>

                      <button
                        type="button"
                        onClick={() => copyText('upi-msg', generatedFee.message)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white ring-1 ring-black/10 px-4 py-2 text-[13px] font-medium text-ink hover:bg-black/[0.03] transition"
                      >
                        {copiedKey === 'upi-msg' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {copiedKey === 'upi-msg' ? 'Message Copied' : 'Copy Payment Message'}
                      </button>

                      {feePhone && (
                        <a
                          href={buildClientWhatsAppUrl(feePhone, generatedFee.message)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-gold py-2 px-4 text-[13px]"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          Send on WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
