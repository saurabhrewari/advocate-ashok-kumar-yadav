import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  CalendarDays,
  Plus,
  Search,
  Download,
  Upload,
  Settings,
  Phone,
  Trash2,
  WifiOff,
  Wifi,
  IndianRupee,
  KeyRound,
  RotateCcw,
  Cloud,
  RefreshCw,
} from 'lucide-react';
import { useLang } from '../context/LangContext';
import { LAWYER, PRACTICE_AREAS } from '../data/legalData';
import { formatDisplayDate, formatLocalDate } from '../utils/bookingHelpers';
import {
  CASE_STAGES,
  COURT_COMPLEXES,
  URGENCY_OPTIONS,
  getAdminPin,
  setAdminPin,
  detectConflict,
  loadPlatformData,
  savePlatformData,
  convertLeadToCase,
  declineLead,
  addDirectCase,
  deleteCase,
  updateCaseStage,
  addCaseHearing,
  verifyDocument,
  addCasePayment,
  togglePaymentStatus,
  generateUpiFeeLink,
  exportChamberBackup,
  importChamberBackup,
  clearDemoData,
  setCasePortalAccess,
  getCaseAccessCode,
  regenerateCaseAccessCode,
  buildClientPortalInviteUrl,
  buildClientAppInviteMessage,
  fetchAdminCloudData,
  syncAdminCloudData,
  changeAdminCloudPin,
  mergeCloudAndLocalData,
} from '../services/platformStore';
import {
  buildCaseUpdateMessage,
  buildClientWhatsAppUrl,
  buildConflictDeclineMessage,
} from '../lib/notifications';

const PIN_SESSION_KEY = 'aky_admin_unlocked';
const PIN_SESSION_VAL_KEY = 'aky_admin_session_pin';

function addDaysISO(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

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
  const [activePin, setActivePin] = useState(() => {
    try {
      return sessionStorage.getItem(PIN_SESSION_VAL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [cloudStatus, setCloudStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'offline'

  // PWA install & offline state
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
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const isIOS = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  }, []);

  const [data, setData] = useState(() => loadPlatformData());
  const [activeTab, setActiveTab] = useState('diary');
  const [diaryFilter, setDiaryFilter] = useState('upcoming');
  const [selectedCaseId, setSelectedCaseId] = useState(() => loadPlatformData().cases[0]?.id || '');
  const [caseSearch, setCaseSearch] = useState('');
  const [showNewCaseForm, setShowNewCaseForm] = useState(false);

  // Inline adjournment quick-update state in Court Diary
  const [adjournCaseId, setAdjournCaseId] = useState('');
  const [adjournDate, setAdjournDate] = useState('');
  const [adjournNote, setAdjournNote] = useState('');

  // New Case direct form state
  const [ncClient, setNcClient] = useState('');
  const [ncPhone, setNcPhone] = useState('');
  const [ncTitle, setNcTitle] = useState('');
  const [ncAreaId, setNcAreaId] = useState(PRACTICE_AREAS[0]?.id || 'civil-litigation');
  const [ncCourt, setNcCourt] = useState(COURT_COMPLEXES[0]);
  const [ncRoom, setNcRoom] = useState('');
  const [ncCnr, setNcCnr] = useState('');
  const [ncOpposing, setNcOpposing] = useState('');
  const [ncCounsel, setNcCounsel] = useState('');
  const [ncDate, setNcDate] = useState(() => formatLocalDate());
  const [ncAgreedFee, setNcAgreedFee] = useState('');
  const [ncPaidFee, setNcPaidFee] = useState('');
  const [ncNotes, setNcNotes] = useState('');

  // Case updater form state
  const [stageVal, setStageVal] = useState('');
  const [hearingDateVal, setHearingDateVal] = useState('');
  const [courtNameVal, setCourtNameVal] = useState('');
  const [courtRoomVal, setCourtRoomVal] = useState('');
  const [cnrVal, setCnrVal] = useState('');
  const [counselVal, setCounselVal] = useState('');
  const [noteVal, setNoteVal] = useState('');
  const [toast, setToast] = useState('');

  // Fee ledger & UPI generator state
  const [feeCaseId, setFeeCaseId] = useState(() => loadPlatformData().cases[0]?.id || '');
  const [feeClientName, setFeeClientName] = useState('');
  const [feePhone, setFeePhone] = useState('');
  const [feePurpose, setFeePurpose] = useState('Stage Consultation / Drafting Fee');
  const [feeAmount, setFeeAmount] = useState('2500');
  const [feeMode, setFeeMode] = useState('UPI');
  const [feeStatus, setFeeStatus] = useState('pending');
  const [generatedFee, setGeneratedFee] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  // Settings: PIN change & backup import
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  const backupInputRef = useRef(null);

  useEffect(() => {
    const onStorage = () => setData(loadPlatformData());
    const onInstallReady = () => setInstallPrompt(window.__akyInstallPrompt || null);
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('storage', onStorage);
    window.addEventListener('aky-install-available', onInstallReady);
    window.addEventListener('aky-app-installed', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('aky-install-available', onInstallReady);
      window.removeEventListener('aky-app-installed', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const todayISO = useMemo(() => formatLocalDate(), []);
  const tomorrowISO = useMemo(() => addDaysISO(todayISO, 1), [todayISO]);
  const weekEndISO = useMemo(() => addDaysISO(todayISO, 7), [todayISO]);

  const selectedCase = useMemo(
    () => data.cases.find((c) => c.id === selectedCaseId) || data.cases[0] || null,
    [data.cases, selectedCaseId]
  );

  useEffect(() => {
    if (!selectedCase) return;
    setStageVal(selectedCase.stage || CASE_STAGES[0]);
    setHearingDateVal(selectedCase.nextHearingDate || '');
    setCourtNameVal(selectedCase.courtName || COURT_COMPLEXES[0]);
    setCourtRoomVal(selectedCase.courtRoom || '');
    setCnrVal(selectedCase.cnrNumber || '');
    setCounselVal(selectedCase.opposingCounsel || '');
    setNoteVal(selectedCase.latestClientNote || '');
  }, [selectedCase?.id, selectedCase?.stage, selectedCase?.nextHearingDate]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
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

  const handleInstallApp = async () => {
    if (installPrompt) {
      try {
        installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setIsInstalled(true);
          setInstallPrompt(null);
          showToast(isHindi ? 'चैंबर 415 ऐप इंस्टॉल हो गया।' : 'Chamber 415 App installed!');
        }
      } catch {
        setActiveTab('settings');
      }
    } else {
      setActiveTab('settings');
    }
  };

  const pullFromCloud = async (pinToUse, silent = false) => {
    if (!pinToUse) return;
    setCloudStatus('syncing');
    const res = await fetchAdminCloudData(pinToUse);
    if (res.ok && res.data) {
      const localNow = loadPlatformData();
      const { merged, hadLocalOnlyItems } = mergeCloudAndLocalData(res.data, localNow);
      savePlatformData(merged);
      setData(merged);
      setSelectedCaseId((prev) => prev || merged.cases[0]?.id || '');
      if (hadLocalOnlyItems) {
        await syncAdminCloudData(pinToUse, merged);
      }
      setCloudStatus('synced');
      if (!silent) showToast(isHindi ? 'क्लाउड डेटा सिंक हो गया।' : 'Synced with Cloudflare Cloud.');
    } else if (res.offline) {
      setCloudStatus('offline');
    }
  };

  // Auto-pull cloud data if session is already unlocked on reload
  useEffect(() => {
    if (unlocked && activePin) {
      pullFromCloud(activePin, true);
    }
  }, [unlocked, activePin]);

  const commitData = (next) => {
    setData(next);
    if (activePin) {
      setCloudStatus('syncing');
      syncAdminCloudData(activePin, next).then((r) => {
        setCloudStatus(r.ok ? 'synced' : 'offline');
      });
    }
  };

  const handleUnlock = async (e) => {
    e.preventDefault();
    const entered = pinInput.trim();
    if (entered.length < 4) {
      setPinError(isHindi ? 'कृपया 4-6 अंकों का पिन दर्ज करें।' : 'Please enter your 4–6 digit Chamber PIN.');
      return;
    }

    setUnlocking(true);
    setPinError('');
    const cloud = await fetchAdminCloudData(entered);
    setUnlocking(false);

    if (cloud.ok && cloud.data) {
      const localNow = loadPlatformData();
      const { merged, hadLocalOnlyItems } = mergeCloudAndLocalData(cloud.data, localNow);
      savePlatformData(merged);
      setAdminPin(entered);
      setData(merged);
      setSelectedCaseId(merged.cases[0]?.id || '');
      setActivePin(entered);
      setUnlocked(true);
      setCloudStatus('synced');
      try {
        sessionStorage.setItem(PIN_SESSION_KEY, 'true');
        sessionStorage.setItem(PIN_SESSION_VAL_KEY, entered);
      } catch {
        /* ignore */
      }
      if (hadLocalOnlyItems) {
        syncAdminCloudData(entered, merged);
      }
      return;
    }

    if (cloud.status === 401) {
      setPinError(isHindi ? 'गलत पिन। कृपया पुनः प्रयास करें।' : 'Incorrect Chamber PIN.');
      return;
    }

    // Offline fallback (courtroom with no internet)
    if (entered === getAdminPin()) {
      setUnlocked(true);
      setActivePin(entered);
      setCloudStatus('offline');
      try {
        sessionStorage.setItem(PIN_SESSION_KEY, 'true');
        sessionStorage.setItem(PIN_SESSION_VAL_KEY, entered);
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
    setActivePin('');
    setPinInput('');
    try {
      sessionStorage.removeItem(PIN_SESSION_KEY);
      sessionStorage.removeItem(PIN_SESSION_VAL_KEY);
    } catch {
      /* ignore */
    }
  };

  // Live conflict check for New Case modal
  const newCaseConflict = useMemo(() => {
    if (!ncOpposing.trim() && !ncClient.trim()) return null;
    return detectConflict(ncOpposing, ncClient, data.cases);
  }, [ncOpposing, ncClient, data.cases]);

  const handleCreateDirectCase = (e) => {
    e.preventDefault();
    if (!ncClient.trim()) return;
    const areaObj = PRACTICE_AREAS.find((a) => a.id === ncAreaId);
    const { data: next, created } = addDirectCase(data, {
      clientName: ncClient,
      phone: ncPhone,
      title: ncTitle,
      practiceAreaId: ncAreaId,
      practiceArea: areaObj?.title || 'Civil Litigation',
      courtName: ncCourt,
      courtRoom: ncRoom,
      cnrNumber: ncCnr,
      opposingParty: ncOpposing,
      opposingCounsel: ncCounsel,
      nextHearingDate: ncDate,
      agreedFee: ncAgreedFee,
      paidFee: ncPaidFee,
      notes: ncNotes,
    });
    commitData(next);
    setSelectedCaseId(created.id);
    setShowNewCaseForm(false);
    setNcClient('');
    setNcPhone('');
    setNcTitle('');
    setNcRoom('');
    setNcCnr('');
    setNcOpposing('');
    setNcCounsel('');
    setNcAgreedFee('');
    setNcPaidFee('');
    setNcNotes('');
    showToast(isHindi ? `नया केस ${created.id} जोड़ा गया।` : `Case ${created.id} added to register.`);
  };

  const handleQuickAdjourn = (caseItem) => {
    if (!adjournDate) return;
    const next = addCaseHearing(data, caseItem.id, {
      date: adjournDate,
      courtRoom: caseItem.courtRoom || caseItem.courtName,
      stage: 'Next Hearing Date',
      notes: adjournNote.trim() || `Next date fixed: ${formatDisplayDate(adjournDate)}`,
    });
    commitData(next);
    setAdjournCaseId('');
    setAdjournDate('');
    setAdjournNote('');
    showToast(
      isHindi
        ? `अगली तारीख़ ${formatDisplayDate(adjournDate)} सेव हो गई।`
        : `Next date updated to ${formatDisplayDate(adjournDate)}.`
    );
  };

  const handleConvertLead = (leadId) => {
    const next = convertLeadToCase(data, leadId);
    commitData(next);
    setSelectedCaseId(leadId);
    setActiveTab('cases');
    showToast(isHindi ? 'लीड सक्रिय केस में बदल दी गई।' : `Lead ${leadId} converted to active case.`);
  };

  const handleDeclineLead = (leadId) => {
    const next = declineLead(data, leadId);
    commitData(next);
    showToast(isHindi ? 'लीड अस्वीकृत चिह्नित की गई।' : `Lead ${leadId} marked declined.`);
  };

  const handleSaveCaseUpdate = (e) => {
    e.preventDefault();
    if (!selectedCase) return;
    const next = updateCaseStage(data, selectedCase.id, {
      stage: stageVal,
      nextHearingDate: hearingDateVal,
      courtName: courtNameVal,
      courtRoom: courtRoomVal,
      cnrNumber: cnrVal,
      opposingCounsel: counselVal,
      latestClientNote: noteVal,
    });
    commitData(next);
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
    commitData(next);
    showToast(isHindi ? 'नई पेशी तारीख़ जोड़ी गई।' : 'Hearing entry added to timeline.');
  };

  const handleDeleteCase = (caseId) => {
    const next = deleteCase(data, caseId);
    commitData(next);
    setSelectedCaseId(next.cases[0]?.id || '');
    showToast(isHindi ? 'केस हटाया गया।' : `Case ${caseId} removed.`);
  };

  const handleVerifyDoc = (docId, nextStatus) => {
    if (!selectedCase) return;
    const next = verifyDocument(data, selectedCase.id, docId, nextStatus);
    commitData(next);
    showToast(nextStatus === 'verified' ? 'Document verified.' : 'Document marked pending.');
  };

  const handleRegenerateCode = (caseItem) => {
    const { data: next, code } = regenerateCaseAccessCode(data, caseItem.id);
    commitData(next);
    showToast(
      isHindi
        ? `नया क्लाइंट एक्सेस कोड ${code} बनाया गया।`
        : `New Client Access Code (${code}) generated & synced.`
    );
  };

  const handleToggleClientApp = (caseItem) => {
    const nextEnabled = caseItem.portalAppEnabled === false;
    const next = setCasePortalAccess(data, caseItem.id, nextEnabled);
    commitData(next);
    showToast(
      nextEnabled
        ? isHindi
          ? 'क्लाइंट ऐप डाउनलोड की अनुमति दी गई।'
          : 'Client App download enabled for this case.'
        : isHindi
        ? 'क्लाइंट ऐप डाउनलोड लॉक किया गया।'
        : 'Client App download locked for this case.'
    );
  };

  const handleSelectFeeCase = (caseId) => {
    setFeeCaseId(caseId);
    const found = data.cases.find((c) => c.id === caseId);
    if (found) {
      setFeeClientName(found.clientName);
      setFeePhone(found.phone);
    }
  };

  const handleRecordFeeEntry = () => {
    const targetId = feeCaseId || data.cases[0]?.id;
    if (!targetId) return;
    const next = addCasePayment(data, targetId, {
      label: feePurpose,
      amount: feeAmount,
      status: feeStatus,
      mode: feeMode,
      date: todayISO,
    });
    commitData(next);
    showToast(isHindi ? 'फ़ीस लेजर में दर्ज की गई।' : `₹${feeAmount} recorded in fee ledger.`);
  };

  const handleTogglePayment = (caseId, billId) => {
    const next = togglePaymentStatus(data, caseId, billId);
    commitData(next);
    showToast(isHindi ? 'भुगतान स्थिति अपडेट हुई।' : 'Payment status updated.');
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

  const handleExportBackup = () => {
    const json = exportChamberBackup(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chamber415-backup-${todayISO}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(isHindi ? 'बैकअप फ़ाइल डाउनलोड हो गई।' : 'Chamber backup JSON downloaded.');
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importChamberBackup(reader.result);
      if (res.ok) {
        commitData(res.data);
        setSelectedCaseId(res.data.cases[0]?.id || '');
        showToast(isHindi ? 'बैकअप सफलतापूर्वक रीस्टोर हुआ।' : 'Chamber backup restored & synced to cloud.');
      } else {
        showToast(res.error);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveNewPin = async (e) => {
    e.preventDefault();
    const res = setAdminPin(newPinInput);
    if (res.ok) {
      if (activePin) {
        await changeAdminCloudPin(activePin, res.pin);
      }
      setActivePin(res.pin);
      try {
        sessionStorage.setItem(PIN_SESSION_VAL_KEY, res.pin);
      } catch {
        /* ignore */
      }
      setNewPinInput('');
      showToast(isHindi ? 'नया चैंबर पिन क्लाउड पर सेव हो गया।' : 'New Chamber PIN saved across all devices.');
    } else {
      showToast(res.error);
    }
  };

  const handleClearDemo = () => {
    const empty = clearDemoData();
    commitData(empty);
    setSelectedCaseId('');
    setConfirmClearDemo(false);
    showToast(isHindi ? 'डिवाइस का स्थानीय डेटा साफ़ हो गया।' : 'Local & cloud register wiped cleanly.');
  };

  // Cause list sorted by nextHearingDate
  const diaryCases = useMemo(() => {
    const sorted = [...data.cases]
      .filter((c) => c.stage !== 'Order / Disposed')
      .sort((a, b) => String(a.nextHearingDate || '9999').localeCompare(String(b.nextHearingDate || '9999')));

    if (diaryFilter === 'today') return sorted.filter((c) => c.nextHearingDate === todayISO);
    if (diaryFilter === 'tomorrow') return sorted.filter((c) => c.nextHearingDate === tomorrowISO);
    if (diaryFilter === 'week') {
      return sorted.filter(
        (c) => c.nextHearingDate && c.nextHearingDate >= todayISO && c.nextHearingDate <= weekEndISO
      );
    }
    return sorted;
  }, [data.cases, diaryFilter, todayISO, tomorrowISO, weekEndISO]);

  const filteredCases = useMemo(() => {
    const q = caseSearch.trim().toLowerCase();
    if (!q) return data.cases;
    return data.cases.filter((c) =>
      [c.id, c.clientName, c.title, c.cnrNumber, c.opposingParty, c.courtName]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [data.cases, caseSearch]);

  const stats = useMemo(() => {
    const todayHearings = data.cases.filter((c) => c.nextHearingDate === todayISO).length;
    const activeLeads = data.leads.filter((l) => l.status === 'new' || l.status === 'conflict_flagged').length;
    const conflicts = data.leads.filter((l) => l.status === 'conflict_flagged').length;
    let totalPaid = 0;
    let totalPending = 0;
    for (const c of data.cases) {
      for (const b of c.billing || []) {
        if (b.status === 'paid') totalPaid += Number(b.amount || 0);
        else totalPending += Number(b.amount || 0);
      }
    }
    return {
      todayHearings,
      leads: activeLeads,
      conflicts,
      cases: data.cases.length,
      totalPaid,
      totalPending,
    };
  }, [data, todayISO]);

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

  const navTabs = [
    { id: 'diary', label: isHindi ? 'कोर्ट डायरी' : 'Court Diary', short: isHindi ? 'डायरी' : 'Diary', icon: CalendarDays },
    { id: 'cases', label: isHindi ? 'केस रजिस्टर' : 'Cases', short: isHindi ? 'केस' : 'Cases', icon: Briefcase },
    { id: 'leads', label: isHindi ? 'पूछताछ' : 'Leads', short: isHindi ? 'लीड्स' : 'Leads', icon: Users, badge: stats.leads },
    { id: 'fees', label: isHindi ? 'फ़ीस खाता' : 'Fee Ledger', short: isHindi ? 'फ़ीस' : 'Fees', icon: IndianRupee },
    { id: 'settings', label: isHindi ? 'ऐप व बैकअप' : 'App & Backup', short: isHindi ? 'ऐप' : 'App', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink pb-24 sm:pb-12">
      {/* App Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b border-paper-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink-soft hover:text-ink transition shrink-0"
              title={at.backToSite}
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{at.backToSite}</span>
            </button>
            <span className="hidden sm:inline text-black/15">|</span>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl overflow-hidden bg-night shrink-0 ring-1 ring-gold/60 shadow-sm">
                <picture>
                  <source srcSet="/advocate-portrait.webp" type="image/webp" />
                  <img
                    src="/advocate-portrait.jpg"
                    alt="Advocate Ashok Kumar Yadav"
                    className="w-full h-full object-cover object-top"
                  />
                </picture>
              </div>
              <div className="leading-tight truncate">
                <p className="text-[13.5px] font-semibold text-ink truncate">Chamber 415 App</p>
                <p className="text-[10.5px] text-ink-muted flex items-center gap-1">
                  {!isOnline ? (
                    <>
                      <WifiOff className="w-2.5 h-2.5 text-amber-600" aria-hidden="true" />
                      <span>Offline Court Mode</span>
                    </>
                  ) : cloudStatus === 'synced' ? (
                    <>
                      <Cloud className="w-2.5 h-2.5 text-emerald-600" aria-hidden="true" />
                      <span>Cloud Synced</span>
                    </>
                  ) : cloudStatus === 'syncing' ? (
                    <>
                      <RefreshCw className="w-2.5 h-2.5 text-gold animate-spin" aria-hidden="true" />
                      <span>Syncing...</span>
                    </>
                  ) : (
                    <>
                      <Wifi className="w-2.5 h-2.5 text-emerald-600" aria-hidden="true" />
                      <span>Online</span>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="inline-flex items-center gap-1.5 rounded-full bg-night text-white hover:bg-black px-3 py-1.5 text-[12px] font-medium transition shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
                <span>{isHindi ? 'ऐप डाउनलोड' : 'Install App'}</span>
              </button>
            )}

            <div
              className="inline-flex rounded-full bg-paper-soft p-0.5 ring-1 ring-black/5 text-[11.5px] font-medium"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded-full transition ${
                  lang === 'en' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`px-2 py-1 rounded-full transition ${
                  lang === 'hi' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                हि
              </button>
            </div>

            {unlocked && isOnline && activePin && (
              <button
                type="button"
                onClick={() => pullFromCloud(activePin, false)}
                className="inline-flex items-center gap-1 rounded-full bg-paper-soft hover:bg-black/[0.06] px-2.5 py-1.5 text-[12px] font-medium text-ink transition"
                title="Sync from Cloudflare Cloud"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-gold ${cloudStatus === 'syncing' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Sync</span>
              </button>
            )}

            {unlocked && (
              <button
                type="button"
                onClick={handleLock}
                className="inline-flex items-center gap-1 rounded-full bg-paper-soft hover:bg-black/[0.06] px-2.5 py-1.5 text-[12px] font-medium text-ink transition"
                aria-label={at.lockBtn}
              >
                <Lock className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                <span className="hidden sm:inline">{at.lockBtn}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        {!unlocked ? (
          <div className="max-w-sm mx-auto rise">
            <div className="text-center">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 mx-auto">
                <div
                  className="absolute -inset-2 rounded-[32px] bg-gold/20 blur-xl pointer-events-none"
                  aria-hidden="true"
                />
                <div className="relative w-full h-full rounded-[28px] overflow-hidden bg-night ring-2 ring-gold/75 shadow-[0_20px_45px_-16px_rgba(11,11,13,0.45)] p-1">
                  <div className="w-full h-full rounded-[22px] overflow-hidden ring-1 ring-white/15">
                    <picture>
                      <source srcSet="/advocate-portrait.webp" type="image/webp" />
                      <img
                        src="/advocate-portrait.jpg"
                        alt="Advocate Ashok Kumar Yadav"
                        className="w-full h-full object-cover object-top"
                      />
                    </picture>
                  </div>
                </div>
                <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-night text-gold-light font-mono text-[10.5px] font-semibold tracking-[0.16em] ring-1 ring-gold/60 shadow-md whitespace-nowrap">
                  AKY · 415
                </span>
              </div>
              <p className="eyebrow mt-6">{at.eyebrow}</p>
              <h1 className="text-[28px] font-semibold tracking-tightest mt-1.5 text-ink">
                {isHindi ? 'चैंबर 415 प्रैक्टिस ऐप' : 'Chamber 415 Practice App'}
              </h1>
              <p className="mt-1.5 text-[14px] text-ink-muted">
                {LAWYER.name} · District Court Rewari
              </p>
            </div>

            <form
              onSubmit={handleUnlock}
              className="mt-7 rounded-[28px] bg-white p-6 sm:p-7 ring-1 ring-black/10 shadow-[0_24px_60px_-28px_rgba(11,11,13,0.18)] space-y-4"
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

              <button type="submit" disabled={unlocking} className="btn-primary w-full py-3.5 disabled:opacity-60">
                <Lock className="w-4 h-4" aria-hidden="true" />
                {unlocking ? (isHindi ? 'खोल रहे हैं...' : 'Unlocking & Syncing...') : at.unlockBtn}
              </button>

              <p className="text-center text-[12px] text-ink-faint">
                {isHindi
                  ? 'निजी चैंबर 415 कार्यक्षेत्र · ऐप सेटिंग्स में पिन बदलें'
                  : 'Private Chamber 415 Workspace · Manage PIN in App Settings'}
              </p>
            </form>

            {!isInstalled && (
              <div className="mt-5 rounded-2xl bg-night text-white p-4 flex items-center justify-between gap-3">
                <div className="text-[12.5px] leading-snug">
                  <p className="font-semibold text-gold-light">
                    {isHindi ? 'फोन पर ऐप की तरह इंस्टॉल करें' : 'Use as a Phone App (Offline Ready)'}
                  </p>
                  <p className="text-white/70 mt-0.5">
                    {isIOS
                      ? 'Safari: Tap Share → Add to Home Screen'
                      : 'Install directly to your Home Screen — works offline in courtrooms.'}
                  </p>
                </div>
                {installPrompt && (
                  <button
                    type="button"
                    onClick={handleInstallApp}
                    className="btn-gold py-2 px-3.5 text-[12px] shrink-0"
                  >
                    Install
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6 rise">
            {/* Top Bar + Toast */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="eyebrow">{LAWYER.chamber} · Rewari · Bawal · Kosli</p>
                <h1 className="text-[26px] sm:text-[34px] font-semibold tracking-tightest mt-0.5 text-ink">
                  {isHindi ? 'चैंबर 415 प्रैक्टिस डायरी' : 'Chamber 415 Practice Diary'}
                </h1>
              </div>

              {toast && (
                <div
                  role="status"
                  className="inline-flex items-center gap-2 rounded-full bg-night text-white px-4 py-2 text-[13px] font-medium shadow-md"
                >
                  <CheckCircle2 className="w-4 h-4 text-gold-light shrink-0" aria-hidden="true" />
                  <span>{toast}</span>
                </div>
              )}
            </div>

            {/* Practice KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {
                  label: isHindi ? 'आज की पेशियाँ' : "Today's Hearings",
                  value: stats.todayHearings,
                  tone: stats.todayHearings > 0 ? 'text-gold' : 'text-ink',
                },
                {
                  label: isHindi ? 'सक्रिय केस' : 'Active Cases',
                  value: stats.cases,
                  tone: 'text-ink',
                },
                {
                  label: isHindi ? 'नई पूछताछ / विवाद' : 'Open Leads',
                  value: stats.conflicts > 0 ? `${stats.leads} (${stats.conflicts}!)` : stats.leads,
                  tone: stats.conflicts > 0 ? 'text-red-700' : 'text-ink',
                },
                {
                  label: isHindi ? 'बकाया फ़ीस' : 'Pending Fees',
                  value: `₹${stats.totalPending.toLocaleString('en-IN')}`,
                  tone: stats.totalPending > 0 ? 'text-amber-700' : 'text-emerald-700',
                },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-2xl bg-white p-4 ring-1 ring-black/8">
                  <p className="text-[11.5px] text-ink-muted">{kpi.label}</p>
                  <p className={`text-[22px] sm:text-[25px] font-semibold tracking-tight mt-1 ${kpi.tone}`}>
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Tab Bar */}
            <div
              className="hidden sm:inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-paper-soft"
              role="tablist"
            >
              {navTabs.map((tab) => {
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
                      active ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-gold" aria-hidden="true" />
                    <span>{tab.label}</span>
                    {tab.badge > 0 && (
                      <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-gold-soft text-gold">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* ==================== TAB 1: COURT DIARY (DAILY CAUSE LIST) ==================== */}
            {activeTab === 'diary' && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-full bg-paper-soft">
                    {[
                      { id: 'upcoming', label: isHindi ? 'सभी आगामी' : 'All Scheduled' },
                      { id: 'today', label: isHindi ? 'आज' : 'Today' },
                      { id: 'tomorrow', label: isHindi ? 'कल' : 'Tomorrow' },
                      { id: 'week', label: isHindi ? 'अगले 7 दिन' : 'Next 7 Days' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setDiaryFilter(f.id)}
                        className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition ${
                          diaryFilter === f.id
                            ? 'bg-night text-white shadow-sm'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('cases');
                      setShowNewCaseForm(true);
                    }}
                    className="btn-primary py-2 px-4 text-[13px]"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    {isHindi ? 'नया केस जोड़ें' : 'Add Court Case'}
                  </button>
                </div>

                {diaryCases.length === 0 ? (
                  <div className="rounded-[24px] bg-white p-8 text-center ring-1 ring-black/8">
                    <CalendarDays className="w-8 h-8 text-gold mx-auto" aria-hidden="true" />
                    <p className="mt-3 text-[15px] font-medium text-ink">
                      {isHindi
                        ? 'इस अवधि में कोई पेशी दर्ज नहीं है।'
                        : 'No hearings scheduled for this filter.'}
                    </p>
                    <p className="mt-1 text-[13px] text-ink-muted">
                      Switch to &ldquo;All Scheduled&rdquo; or add a new court case to your Chamber Diary.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {diaryCases.map((c) => {
                      const isToday = c.nextHearingDate === todayISO;
                      const isAdjourning = adjournCaseId === c.id;
                      return (
                        <article
                          key={c.id}
                          className={`rounded-[24px] bg-white p-5 sm:p-6 ring-1 transition ${
                            isToday ? 'ring-gold shadow-[0_14px_34px_-18px_rgba(176,141,87,0.35)]' : 'ring-black/10'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${
                                    isToday
                                      ? 'bg-night text-gold-light'
                                      : 'bg-gold-soft text-gold'
                                  }`}
                                >
                                  {isToday ? 'TODAY · ' : ''}
                                  {c.nextHearingDate ? formatDisplayDate(c.nextHearingDate) : 'Date TBD'}
                                </span>
                                <span className="font-mono text-[11.5px] font-semibold text-ink-muted">
                                  {c.id}
                                </span>
                                {c.cnrNumber && c.cnrNumber !== 'Pending Filing' && (
                                  <span className="font-mono text-[11.5px] text-ink-faint">
                                    CNR: {c.cnrNumber}
                                  </span>
                                )}
                              </div>
                              <h2 className="text-[18px] font-semibold text-ink mt-2">
                                {c.title}
                              </h2>
                              <p className="text-[13px] text-ink-muted mt-0.5">
                                <span className="font-medium text-ink">{c.courtName}</span> · {c.courtRoom}
                              </p>
                              <p className="text-[13px] text-ink-soft mt-1">
                                Client: <span className="font-medium">{c.clientName}</span> · vs{' '}
                                <span className="font-medium">{c.opposingParty}</span>
                              </p>
                            </div>

                            <span className="px-3 py-1 rounded-full text-[12px] font-medium bg-paper-soft text-ink-soft">
                              {c.stage}
                            </span>
                          </div>

                          {c.latestClientNote && (
                            <p className="mt-3 text-[13.5px] text-ink-muted bg-paper-soft/70 rounded-xl px-3.5 py-2.5">
                              {c.latestClientNote}
                            </p>
                          )}

                          {/* Inline Quick Adjournment Bar */}
                          {isAdjourning && (
                            <div className="mt-4 rounded-2xl bg-paper-soft p-4 space-y-3">
                              <p className="text-[12.5px] font-semibold text-ink">
                                {isHindi ? 'अगली पेशी तारीख़ दर्ज करें' : 'Set Next Court Date (Adjournment)'}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input
                                  type="date"
                                  value={adjournDate}
                                  onChange={(e) => setAdjournDate(e.target.value)}
                                  className="field py-2 text-[14px] bg-white"
                                />
                                <input
                                  type="text"
                                  value={adjournNote}
                                  onChange={(e) => setAdjournNote(e.target.value)}
                                  placeholder="Purpose / Order note (e.g. Arguments on stay)"
                                  className="field py-2 text-[14px] bg-white"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdjourn(c)}
                                  className="btn-primary py-2 px-4 text-[12.5px]"
                                >
                                  Save Next Date
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAdjournCaseId('')}
                                  className="text-[12.5px] font-medium text-ink-muted px-3 py-2"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setAdjournCaseId(isAdjourning ? '' : c.id);
                                setAdjournDate(c.nextHearingDate || todayISO);
                                setAdjournNote('');
                              }}
                              className="btn-primary py-2 px-3.5 text-[12.5px]"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                              {isHindi ? 'अगली तारीख़' : 'Next Date'}
                            </button>

                            {c.phone && (
                              <a
                                href={`tel:+91${c.phone}`}
                                className="inline-flex items-center gap-1.5 rounded-full bg-paper-soft hover:bg-black/[0.06] px-3.5 py-2 text-[12.5px] font-medium text-ink transition"
                              >
                                <Phone className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                                Call
                              </a>
                            )}

                            {c.phone && (
                              <a
                                href={buildClientWhatsAppUrl(c.phone, buildCaseUpdateMessage(c))}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-gold py-2 px-3.5 text-[12.5px]"
                              >
                                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                WhatsApp Update
                              </a>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCaseId(c.id);
                                setActiveTab('cases');
                              }}
                              className="inline-flex items-center gap-1.5 rounded-full bg-white ring-1 ring-black/10 px-3.5 py-2 text-[12.5px] font-medium text-ink-soft hover:text-ink transition"
                            >
                              Open File
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* ==================== TAB 2: CASE REGISTER & DOC VERIFICATION ==================== */}
            {activeTab === 'cases' && (
              <section className="space-y-5">
                {/* Search + Add New Case Bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search
                      className="w-4 h-4 text-ink-faint absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={caseSearch}
                      onChange={(e) => setCaseSearch(e.target.value)}
                      placeholder={
                        isHindi
                          ? 'क्लाइंट, केस, CNR या विपक्षी का नाम खोजें...'
                          : 'Search client, case title, CNR, opposing party...'
                      }
                      className="field pl-10 py-2.5 text-[14px]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNewCaseForm((v) => !v)}
                    className="btn-primary py-2.5 px-5 text-[13.5px] shrink-0"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    {showNewCaseForm
                      ? isHindi
                        ? 'फ़ॉर्म बंद करें'
                        : 'Close Form'
                      : isHindi
                      ? 'नया केस दर्ज करें'
                      : 'Add New Case'}
                  </button>
                </div>

                {/* Direct New Case Form */}
                {showNewCaseForm && (
                  <form
                    onSubmit={handleCreateDirectCase}
                    className="rounded-[24px] bg-white p-5 sm:p-6 ring-1 ring-gold/40 shadow-sm space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-[18px] font-semibold text-ink">
                        {isHindi ? 'नया कोर्ट केस जोड़ें' : 'Register New Court Case'}
                      </h2>
                      <span className="text-[12px] text-ink-muted">Walk-in / Existing File</span>
                    </div>

                    {newCaseConflict && (
                      <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 flex items-start gap-2.5 text-[13px] text-red-900">
                        <ShieldAlert className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <span className="font-semibold">Conflict Check Alert:</span> Matched &ldquo;
                          {newCaseConflict.matchedParty}&rdquo; in Case{' '}
                          <span className="font-mono">{newCaseConflict.caseId}</span> (
                          {newCaseConflict.reason}).
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Client Full Name *
                        </label>
                        <input
                          required
                          value={ncClient}
                          onChange={(e) => setNcClient(e.target.value)}
                          placeholder="e.g. Rajesh Kumar"
                          className="field py-2.5 text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Client Mobile (10 digits)
                        </label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          value={ncPhone}
                          onChange={(e) => setNcPhone(e.target.value)}
                          placeholder="98120 XXXXX"
                          className="field py-2.5 text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Opposing Party (Conflict Check)
                        </label>
                        <input
                          value={ncOpposing}
                          onChange={(e) => setNcOpposing(e.target.value)}
                          placeholder="e.g. Suresh Chand / State"
                          className="field py-2.5 text-[14px]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Case Title / Matter
                        </label>
                        <input
                          value={ncTitle}
                          onChange={(e) => setNcTitle(e.target.value)}
                          placeholder="e.g. Civil Suit for Permanent Injunction / Regular Bail"
                          className="field py-2.5 text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Practice Category
                        </label>
                        <select
                          value={ncAreaId}
                          onChange={(e) => setNcAreaId(e.target.value)}
                          className="field py-2.5 text-[14px]"
                        >
                          {PRACTICE_AREAS.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Court Complex
                        </label>
                        <select
                          value={ncCourt}
                          onChange={(e) => setNcCourt(e.target.value)}
                          className="field py-2.5 text-[14px]"
                        >
                          {COURT_COMPLEXES.map((ct) => (
                            <option key={ct} value={ct}>
                              {ct}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Court Room / Judge Bench
                        </label>
                        <input
                          value={ncRoom}
                          onChange={(e) => setNcRoom(e.target.value)}
                          placeholder="e.g. Court Room No. 3"
                          className="field py-2.5 text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Case No. / CNR Number
                        </label>
                        <input
                          value={ncCnr}
                          onChange={(e) => setNcCnr(e.target.value)}
                          placeholder="HRRE02-XXXXXX-2026"
                          className="field py-2.5 text-[14px] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Next Hearing Date
                        </label>
                        <input
                          type="date"
                          value={ncDate}
                          onChange={(e) => setNcDate(e.target.value)}
                          className="field py-2.5 text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Agreed Total Fee (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={ncAgreedFee}
                          onChange={(e) => setNcAgreedFee(e.target.value)}
                          placeholder="e.g. 15000"
                          className="field py-2.5 text-[14px] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">
                          Advance Received (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={ncPaidFee}
                          onChange={(e) => setNcPaidFee(e.target.value)}
                          placeholder="e.g. 5000"
                          className="field py-2.5 text-[14px] font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[12px] font-medium text-ink-soft mb-1">
                        Purpose / Initial Case Notes
                      </label>
                      <input
                        value={ncNotes}
                        onChange={(e) => setNcNotes(e.target.value)}
                        placeholder="e.g. Notice issued; file vakalatnama & written statement on next date"
                        className="field py-2.5 text-[14px]"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <button type="submit" className="btn-primary py-2.5 px-6 text-[13.5px]">
                        Save to Chamber Register
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowNewCaseForm(false)}
                        className="text-[13px] font-medium text-ink-muted px-3 py-2"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {filteredCases.length === 0 ? (
                  <div className="rounded-[24px] bg-white p-8 text-center ring-1 ring-black/8">
                    <p className="text-[15px] font-medium text-ink">No matching cases found.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
                    {/* Case selector sidebar */}
                    <div className="space-y-2.5">
                      {filteredCases.map((c) => {
                        const active = selectedCase && c.id === selectedCase.id;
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
                                {c.nextHearingDate ? formatDisplayDate(c.nextHearingDate) : c.stage}
                              </span>
                            </div>
                            <p className="text-[14.5px] font-semibold mt-1 line-clamp-1">{c.clientName}</p>
                            <p
                              className={`text-[12.5px] mt-0.5 line-clamp-1 ${
                                active ? 'text-white/75' : 'text-ink-muted'
                              }`}
                            >
                              {c.title}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Case Updater & Document Verification */}
                    {selectedCase && (
                      <div className="space-y-6">
                        <form
                          onSubmit={handleSaveCaseUpdate}
                          className="rounded-[24px] bg-white p-5 sm:p-6 ring-1 ring-black/10 space-y-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <span className="font-mono text-[12px] text-gold font-semibold">
                                {selectedCase.id}
                              </span>
                              <h2 className="text-[20px] font-semibold text-ink">{selectedCase.title}</h2>
                              <p className="text-[13px] text-ink-muted">
                                Client: {selectedCase.clientName}{' '}
                                {selectedCase.phone ? `(+91 ${selectedCase.phone})` : ''} · vs{' '}
                                {selectedCase.opposingParty}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteCase(selectedCase.id)}
                              className="inline-flex items-center gap-1 rounded-full text-[12px] text-red-700 hover:bg-red-50 px-3 py-1.5 transition"
                              title="Remove case"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Delete
                            </button>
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
                              <label htmlFor="case-court" className="block text-[12px] font-medium text-ink-soft mb-1">
                                Court Complex
                              </label>
                              <select
                                id="case-court"
                                value={courtNameVal}
                                onChange={(e) => setCourtNameVal(e.target.value)}
                                className="field py-2.5 text-[14.5px]"
                              >
                                {COURT_COMPLEXES.map((ct) => (
                                  <option key={ct} value={ct}>
                                    {ct}
                                  </option>
                                ))}
                              </select>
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
                                CNR / Case Number
                              </label>
                              <input
                                id="case-cnr"
                                value={cnrVal}
                                onChange={(e) => setCnrVal(e.target.value)}
                                className="field py-2.5 text-[14.5px] font-mono"
                              />
                            </div>

                            <div>
                              <label htmlFor="case-counsel" className="block text-[12px] font-medium text-ink-soft mb-1">
                                Opposing Counsel
                              </label>
                              <input
                                id="case-counsel"
                                value={counselVal}
                                onChange={(e) => setCounselVal(e.target.value)}
                                className="field py-2.5 text-[14.5px]"
                              />
                            </div>
                          </div>

                          <div>
                            <label htmlFor="case-note" className="block text-[12px] font-medium text-ink-soft mb-1">
                              Hearing Purpose / Client Update Note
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
                              Log Hearing
                            </button>
                            {selectedCase.phone && (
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
                            )}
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
                              {copiedKey === 'wa-case' ? 'Copied' : 'Copy Update'}
                            </button>
                          </div>
                        </form>

                        {/* Client App Permission & Invite Link */}
                        <div className="rounded-[24px] bg-night text-white p-5 sm:p-6 space-y-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="text-[11px] uppercase tracking-[0.15em] text-gold-light font-semibold">
                                {isHindi ? 'क्लाइंट पोर्टल ऐप अनुमति' : 'Client Portal App Permission'}
                              </p>
                              <p className="text-[13px] text-white/75 mt-0.5">
                                {selectedCase.portalAppEnabled !== false
                                  ? isHindi
                                    ? 'क्लाइंट अपने फोन पर केस ट्रैकर ऐप डाउनलोड कर सकता है।'
                                    : 'Allowed — Client can install the Case Tracker App on their phone via invite link.'
                                  : isHindi
                                  ? 'लॉक — क्लाइंट को ऐप डाउनलोड की अनुमति नहीं है।'
                                  : 'Locked — Client App download is disabled for this case.'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleClientApp(selectedCase)}
                              className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition shrink-0 ${
                                selectedCase.portalAppEnabled !== false
                                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30 hover:bg-emerald-500/30'
                                  : 'bg-white/10 text-white/75 ring-1 ring-white/15 hover:bg-white/15'
                              }`}
                            >
                              {selectedCase.portalAppEnabled !== false
                                ? 'App Access: Allowed ✓'
                                : 'App Access: Locked'}
                            </button>
                          </div>

                          {selectedCase.portalAppEnabled !== false && (
                            <div className="space-y-3 pt-1">
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/5 px-3.5 py-2.5 ring-1 ring-white/10">
                                <div className="text-[12.5px]">
                                  <span className="text-white/60">Private Client Access Code: </span>
                                  <span className="font-mono font-bold text-gold-light tracking-[0.2em] text-[14px]">
                                    {getCaseAccessCode(selectedCase)}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRegenerateCode(selectedCase)}
                                  className="text-[11.5px] font-medium text-white/75 hover:text-white underline underline-offset-4"
                                >
                                  Regenerate Code
                                </button>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {selectedCase.phone && (
                                  <a
                                    href={buildClientWhatsAppUrl(
                                      selectedCase.phone,
                                      buildClientAppInviteMessage(selectedCase)
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-gold py-2 px-4 text-[12.5px]"
                                  >
                                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                    {isHindi ? 'WhatsApp पर क्लाइंट ऐप लिंक भेजें' : 'Send Client App Invite (WhatsApp)'}
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText('client-invite', buildClientPortalInviteUrl(selectedCase))
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 px-3.5 py-2 text-[12.5px] font-medium text-white transition"
                                >
                                  {copiedKey === 'client-invite' ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                  {copiedKey === 'client-invite' ? 'Invite Link Copied' : 'Copy Client App Link'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Document Verification */}
                        <div className="rounded-[24px] bg-white p-5 sm:p-6 ring-1 ring-black/10">
                          <h3 className="text-[17px] font-semibold text-ink flex items-center gap-2 mb-4">
                            <FileCheck className="w-4 h-4 text-gold" aria-hidden="true" />
                            Document Verification Checklist
                          </h3>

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
                    )}
                  </div>
                )}
              </section>
            )}

            {/* ==================== TAB 3: LEAD & CONFLICT QUEUE ==================== */}
            {activeTab === 'leads' && (
              <section className="space-y-4">
                {data.leads.length === 0 ? (
                  <div className="rounded-[24px] bg-white p-8 text-center ring-1 ring-black/8">
                    <p className="text-[15px] font-medium text-ink">No consultation leads yet.</p>
                    <p className="mt-1 text-[13px] text-ink-muted">
                      Bookings submitted on your website automatically appear here with conflict screening.
                    </p>
                  </div>
                ) : (
                  data.leads.map((lead) => {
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
                          {lead.phone && (
                            <a
                              href={`tel:+91${lead.phone}`}
                              className="inline-flex items-center gap-1.5 rounded-full bg-paper-soft hover:bg-black/[0.06] px-4 py-2 text-[13px] font-medium text-ink transition"
                            >
                              <Phone className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                              Call
                            </a>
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
                  })
                )}
              </section>
            )}

            {/* ==================== TAB 4: FEE LEDGER & DIGITAL UPI LINK ==================== */}
            {activeTab === 'fees' && (
              <section className="space-y-6">
                {/* Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-white p-4 ring-1 ring-black/8">
                    <p className="text-[12px] text-ink-muted">Total Collected</p>
                    <p className="text-[24px] font-semibold text-emerald-700 mt-1 font-mono">
                      ₹{stats.totalPaid.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 ring-1 ring-black/8">
                    <p className="text-[12px] text-ink-muted">Pending Balance</p>
                    <p className="text-[24px] font-semibold text-amber-700 mt-1 font-mono">
                      ₹{stats.totalPending.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 ring-1 ring-black/8">
                    <p className="text-[12px] text-ink-muted">Total Billed</p>
                    <p className="text-[24px] font-semibold text-ink mt-1 font-mono">
                      ₹{(stats.totalPaid + stats.totalPending).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Record Fee / Generate UPI Link */}
                  <form
                    onSubmit={handleGenerateUpi}
                    className="rounded-[24px] bg-white p-5 sm:p-6 ring-1 ring-black/10 space-y-4"
                  >
                    <div>
                      <h2 className="text-[18px] font-semibold text-ink">
                        Record Fee &amp; Generate UPI Link
                      </h2>
                      <p className="text-[12.5px] text-ink-muted mt-0.5">
                        UPI ID: <span className="font-mono text-ink">{LAWYER.upiId}</span>
                      </p>
                    </div>

                    <div>
                      <label htmlFor="fee-case" className="block text-[12px] font-medium text-ink-soft mb-1">
                        Select Case
                      </label>
                      <select
                        id="fee-case"
                        value={feeCaseId}
                        onChange={(e) => handleSelectFeeCase(e.target.value)}
                        className="field py-2.5 text-[14px]"
                      >
                        <option value="">-- General / Walk-in Client --</option>
                        {data.cases.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.id} — {c.clientName} ({c.title})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="fee-client" className="block text-[12px] font-medium text-ink-soft mb-1">
                          Client Name
                        </label>
                        <input
                          id="fee-client"
                          value={feeClientName}
                          onChange={(e) => setFeeClientName(e.target.value)}
                          placeholder="e.g. Harish Yadav"
                          className="field py-2.5 text-[14px]"
                        />
                      </div>
                      <div>
                        <label htmlFor="fee-phone" className="block text-[12px] font-medium text-ink-soft mb-1">
                          Client Mobile
                        </label>
                        <input
                          id="fee-phone"
                          type="tel"
                          inputMode="numeric"
                          value={feePhone}
                          onChange={(e) => setFeePhone(e.target.value)}
                          placeholder="98120 00415"
                          className="field py-2.5 text-[14px]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label htmlFor="fee-amount" className="block text-[12px] font-medium text-ink-soft mb-1">
                          Amount (₹)
                        </label>
                        <input
                          id="fee-amount"
                          type="number"
                          min="1"
                          value={feeAmount}
                          onChange={(e) => setFeeAmount(e.target.value)}
                          className="field py-2.5 text-[14px] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">Mode</label>
                        <select
                          value={feeMode}
                          onChange={(e) => setFeeMode(e.target.value)}
                          className="field py-2.5 text-[14px]"
                        >
                          <option value="UPI">UPI</option>
                          <option value="Cash">Cash</option>
                          <option value="Bank">Bank Transfer</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-ink-soft mb-1">Status</label>
                        <select
                          value={feeStatus}
                          onChange={(e) => setFeeStatus(e.target.value)}
                          className="field py-2.5 text-[14px]"
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="fee-purpose" className="block text-[12px] font-medium text-ink-soft mb-1">
                        Purpose / Stage
                      </label>
                      <input
                        id="fee-purpose"
                        value={feePurpose}
                        onChange={(e) => setFeePurpose(e.target.value)}
                        className="field py-2.5 text-[14px]"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={handleRecordFeeEntry}
                        className="btn-primary py-2.5 px-5 text-[13.5px]"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        Save to Ledger
                      </button>
                      <button type="submit" className="btn-gold py-2.5 px-5 text-[13.5px]">
                        <Smartphone className="w-4 h-4" aria-hidden="true" />
                        Generate UPI Link
                      </button>
                    </div>
                  </form>

                  {/* Case Fee Ledger & Generated UPI Preview */}
                  <div className="space-y-5">
                    {generatedFee && (
                      <div className="rounded-[24px] bg-night text-white p-5 sm:p-6 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] uppercase tracking-[0.14em] text-gold-light font-semibold">
                            UPI Payment Request Ready
                          </span>
                          <span className="font-mono text-[18px] font-semibold">
                            ₹{generatedFee.amount}
                          </span>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-[12.5px] text-white/85 bg-white/5 rounded-2xl p-3.5 ring-1 ring-white/10 leading-relaxed">
                          {generatedFee.message}
                        </pre>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => copyText('upi-msg', generatedFee.message)}
                            className="btn-gold py-2 px-4 text-[12.5px]"
                          >
                            {copiedKey === 'upi-msg' ? (
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {copiedKey === 'upi-msg' ? 'Copied' : 'Copy Message'}
                          </button>
                          {feePhone && (
                            <a
                              href={buildClientWhatsAppUrl(feePhone, generatedFee.message)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-white text-night px-4 py-2 text-[12.5px] font-semibold hover:bg-white/90 transition"
                            >
                              <Send className="w-3.5 h-3.5" aria-hidden="true" />
                              Send on WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="rounded-[24px] bg-white p-5 sm:p-6 ring-1 ring-black/10">
                      <h3 className="text-[16.5px] font-semibold text-ink mb-3">
                        Recent Chamber Fee Entries
                      </h3>
                      <ul className="divide-y divide-paper-line">
                        {data.cases.flatMap((c) =>
                          (c.billing || []).map((b) => ({
                            ...b,
                            caseId: c.id,
                            clientName: c.clientName,
                          }))
                        ).length === 0 ? (
                          <li className="py-4 text-[13.5px] text-ink-muted">
                            No fee entries recorded yet.
                          </li>
                        ) : (
                          data.cases
                            .flatMap((c) =>
                              (c.billing || []).map((b) => ({
                                ...b,
                                caseId: c.id,
                                clientName: c.clientName,
                              }))
                            )
                            .map((entry) => (
                              <li
                                key={`${entry.caseId}-${entry.id}`}
                                className="py-3 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-[14px] font-medium text-ink truncate">
                                    {entry.clientName} · {entry.label}
                                  </p>
                                  <p className="text-[12px] text-ink-muted font-mono">
                                    {entry.caseId} · {entry.mode || 'UPI'} · {entry.date}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                  <span className="font-mono text-[14px] font-semibold text-ink">
                                    ₹{Number(entry.amount).toLocaleString('en-IN')}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleTogglePayment(entry.caseId, entry.id)}
                                    className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition ${
                                      entry.status === 'paid'
                                        ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                    }`}
                                    title="Click to toggle Paid / Pending"
                                  >
                                    {entry.status === 'paid' ? 'Paid ✓' : 'Mark Paid'}
                                  </button>
                                </div>
                              </li>
                            ))
                        )}
                      </ul>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ==================== TAB 5: APP INSTALL, BACKUP & PIN SETTINGS ==================== */}
            {activeTab === 'settings' && (
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Installable App Card */}
                <div className="rounded-[24px] bg-night text-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] uppercase tracking-[0.16em] text-gold-light font-semibold">
                      Downloadable Chamber App (PWA)
                    </span>
                    {isInstalled && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300">
                        Installed ✓
                      </span>
                    )}
                  </div>
                  <h2 className="text-[22px] font-semibold">Chamber 415 on Your Home Screen</h2>
                  <p className="text-[13.5px] text-white/75 leading-relaxed">
                    Install this workspace directly onto your Android phone, iPhone, or laptop. It
                    opens full-screen without browser bars, launches straight into your PIN-locked
                    Court Diary, and stays accessible offline inside Rewari, Bawal &amp; Kosli
                    courtrooms.
                  </p>

                  {isInstalled ? (
                    <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 text-[13px] text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>You are running the installed Chamber 415 App (Offline Ready).</span>
                    </div>
                  ) : installPrompt ? (
                    <button
                      type="button"
                      onClick={handleInstallApp}
                      className="btn-gold w-full py-3.5 text-[14px]"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      Install Chamber 415 App Now
                    </button>
                  ) : (
                    <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 space-y-2 text-[13px] text-white/85">
                      <p className="font-semibold text-gold-light">
                        {isIOS ? 'Install on iPhone / iPad (Safari):' : 'Install on Phone or Laptop:'}
                      </p>
                      <ol className="list-decimal list-inside space-y-1 text-white/75">
                        {isIOS ? (
                          <>
                            <li>Tap the <strong>Share</strong> icon (square with upward arrow) at the bottom of Safari.</li>
                            <li>Scroll down and tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.</li>
                          </>
                        ) : (
                          <>
                            <li>In Chrome / Edge, tap the <strong>⋮ Menu</strong> (or the install icon in the address bar).</li>
                            <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                          </>
                        )}
                      </ol>
                    </div>
                  )}
                </div>

                {/* Backup, Restore, PIN & Clear Demo */}
                <div className="space-y-5">
                  <div className="rounded-[24px] bg-white p-6 ring-1 ring-black/10 space-y-4">
                    <div>
                      <h3 className="text-[17px] font-semibold text-ink">
                        Private Device Backup &amp; Restore
                      </h3>
                      <p className="text-[13px] text-ink-muted mt-1">
                        All cases, diary dates, and fee entries stay privately on your device.
                        Export a JSON backup weekly or when switching phones.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={handleExportBackup}
                        className="btn-primary py-2.5 px-4 text-[13px]"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        Export Backup (.json)
                      </button>
                      <button
                        type="button"
                        onClick={() => backupInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-paper-soft hover:bg-black/[0.06] px-4 py-2.5 text-[13px] font-medium text-ink transition"
                      >
                        <Upload className="w-4 h-4 text-gold" aria-hidden="true" />
                        Restore Backup
                      </button>
                      <input
                        ref={backupInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={handleImportBackup}
                        className="hidden"
                      />
                    </div>
                  </div>

                  <form
                    onSubmit={handleSaveNewPin}
                    className="rounded-[24px] bg-white p-6 ring-1 ring-black/10 space-y-3"
                  >
                    <h3 className="text-[16px] font-semibold text-ink flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-gold" aria-hidden="true" />
                      Change Chamber PIN
                    </h3>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={newPinInput}
                        onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="New 4–6 digit PIN"
                        className="field py-2.5 text-[14px] font-mono flex-1"
                      />
                      <button type="submit" className="btn-primary py-2.5 px-4 text-[13px] shrink-0">
                        Update PIN
                      </button>
                    </div>
                  </form>

                  <div className="rounded-[24px] bg-white p-6 ring-1 ring-black/10 space-y-3">
                    <h3 className="text-[16px] font-semibold text-ink flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 text-gold" aria-hidden="true" />
                      Reset Local Device Register
                    </h3>
                    <p className="text-[13px] text-ink-muted">
                      Permanently clear all cases, leads, and fee entries stored on this device.
                      Export a JSON backup first if you want to keep a copy.
                    </p>
                    {!confirmClearDemo ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClearDemo(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-800 px-4 py-2 text-[13px] font-medium transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Wipe Local Data
                      </button>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleClearDemo}
                          className="rounded-full bg-red-700 text-white px-4 py-2 text-[13px] font-semibold hover:bg-red-800 transition"
                        >
                          Confirm Wipe All
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearDemo(false)}
                          className="text-[13px] text-ink-muted px-3 py-2"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Native-style Mobile Bottom App Navigation Bar (visible on phone when unlocked) */}
      {unlocked && (
        <nav
          aria-label="Chamber App Navigation"
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-paper-line pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 h-16">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium relative transition ${
                    active ? 'text-ink' : 'text-ink-faint'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${active ? 'text-gold' : 'text-ink-faint'}`}
                    aria-hidden="true"
                  />
                  <span>{tab.short}</span>
                  {tab.badge > 0 && (
                    <span className="absolute top-1.5 right-3.5 w-4 h-4 rounded-full bg-gold text-white text-[9.5px] font-bold flex items-center justify-center">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
