import { LAWYER } from '../data/legalData.js';
import { buildUpiUri, validateIndianMobile } from '../utils/bookingHelpers.js';

const STORAGE_KEY = 'aky_legal_platform_v2';
const PIN_STORAGE_KEY = 'aky_admin_pin_v1';

export const ADMIN_PIN = '4150';

export const COURT_COMPLEXES = [
  'District & Sessions Court, Rewari',
  'Civil Judge (Jr. Div.), Rewari',
  'Family Court, Rewari',
  'Civil Court, Bawal',
  'Judicial Complex, Kosli',
  'SDM / Revenue Court, Rewari',
];

export const DEMO_PORTAL_CREDENTIALS = {
  ref: 'AKY-415-DEMO',
  phone: '9812000415',
  otp: '4150',
};

export const CASE_STAGES = [
  'Consultation Completed',
  'Documents Verified',
  'Draft Prepared',
  'Filed in Court',
  'Next Hearing Date',
  'Order / Disposed',
];

export const URGENCY_OPTIONS = [
  {
    id: 'normal',
    label: 'Standard',
    labelHi: 'सामान्य',
    hint: 'Regular legal advice or filing',
    hintHi: 'सामान्य कानूनी सलाह या फाइलिंग',
  },
  {
    id: 'summons',
    label: 'Court Notice',
    labelHi: 'कोर्ट नोटिस',
    hint: 'Upcoming reply or appearance date',
    hintHi: 'जवाब या पेशी की तारीख नज़दीक है',
  },
  {
    id: 'urgent',
    label: 'Urgent Bail',
    labelHi: 'तत्काल ज़मानत',
    hint: 'Time-sensitive police or limitation matter',
    hintHi: 'तत्काल पुलिस या ज़मानत मामला',
  },
];

export const DEFAULT_DOC_CHECKLIST = {
  'property-land': [
    'Aadhaar / ID Proof',
    'Property Registry / Sale Deed',
    'Latest Jamabandi / Mutation',
    'Site Plan / Court Notice',
  ],
  'criminal-bail': [
    'Aadhaar / ID Proof',
    'FIR Copy / DDR',
    'Arrest Memo / Bail Order (if any)',
  ],
  'civil-litigation': [
    'Aadhaar / ID Proof',
    'Agreement / Contract Copy',
    'Payment / Bank Proof',
    'Legal Notice Copy',
  ],
  'matrimonial-family': [
    'Aadhaar / ID Proof',
    'Marriage Proof / Certificate',
    'Prior Notice / Petition Copy',
  ],
  'cheque-bounce': [
    'Aadhaar / ID Proof',
    'Dishonored Cheque Copy',
    'Bank Return Memo',
    'Statutory Notice / Proof',
  ],
  'mact-revenue': [
    'Aadhaar / ID Proof',
    'Accident FIR / MLR / Bills',
    'Insurance / RC or Land Fard',
  ],
};

const SEED_DATA = {
  leads: [
    {
      id: 'AKY-4102',
      clientName: 'Ramesh Kumar',
      phone: '9812011223',
      city: 'Rewari',
      practiceAreaId: 'property-land',
      practiceArea: 'Property & Land',
      opposingParty: 'Suresh Chand & Others',
      urgency: 'summons',
      mode: 'chamber',
      fee: 'Free',
      date: '2026-12-07',
      slotLabel: 'Morning (10 – 1)',
      utr: 'N/A',
      summary: 'Ancestral agricultural land partition and stay order inquiry in Rewari tehsil.',
      status: 'new',
      conflictMatch: null,
      createdAt: '2026-12-05T09:15:00.000Z',
    },
    {
      id: 'AKY-4108',
      clientName: 'Vikram Singh',
      phone: '9812044556',
      city: 'Bawal',
      practiceAreaId: 'criminal-bail',
      practiceArea: 'Criminal & Bail',
      opposingParty: 'State of Haryana',
      urgency: 'urgent',
      mode: 'phone',
      fee: '₹99',
      date: '2026-12-06',
      slotLabel: 'Evening (5 – 7)',
      utr: '434019283746',
      summary: 'Urgent anticipatory bail guidance needed for FIR registered at PS Bawal.',
      status: 'new',
      conflictMatch: null,
      createdAt: '2026-12-05T11:30:00.000Z',
    },
    {
      id: 'AKY-4115',
      clientName: 'Maheshwari Devi',
      phone: '9812077889',
      city: 'Kosli',
      practiceAreaId: 'property-land',
      practiceArea: 'Property & Land',
      opposingParty: 'Harish Yadav',
      urgency: 'normal',
      mode: 'chamber',
      fee: 'Free',
      date: '2026-12-08',
      slotLabel: 'Afternoon (2 – 4)',
      utr: 'N/A',
      summary: 'Boundary demarcation dispute adjacent to Sector 4 agricultural plot.',
      status: 'conflict_flagged',
      conflictMatch: {
        conflict: true,
        caseId: 'AKY-415-DEMO',
        matchedParty: 'Harish Yadav',
        caseTitle: 'Ancestral Land Partition & Stay Suit',
        reason: 'Opposing party matches existing client',
      },
      createdAt: '2026-12-05T13:05:00.000Z',
    },
  ],
  cases: [
    {
      id: 'AKY-415-DEMO',
      clientName: 'Harish Yadav',
      phone: '9812000415',
      title: 'Ancestral Land Partition & Stay Suit',
      practiceArea: 'Property & Land',
      courtName: 'Civil Judge (Jr. Div.), District Court Rewari',
      courtRoom: 'Court Room No. 4, Judicial Complex Rewari',
      cnrNumber: 'HRRE02-001482-2026',
      stage: 'Filed in Court',
      nextHearingDate: '2026-12-12',
      opposingParty: 'Mahesh Kumar & Sons',
      opposingCounsel: 'Adv. R. P. Sharma (Rewari Bar)',
      latestClientNote:
        'Plaint and interim stay application filed. Next date is fixed for notice & appearance of opposite party.',
      hearings: [
        {
          id: 'hr-1',
          date: '2026-11-24',
          courtRoom: 'Filing Counter · District Court Rewari',
          stage: 'Filed in Court',
          notes: 'Suit registered and CNR number allotted. Court fee receipt attached to file.',
        },
        {
          id: 'hr-2',
          date: '2026-12-12',
          courtRoom: 'Court Room No. 4, Judicial Complex Rewari',
          stage: 'Next Hearing Date',
          notes: 'Notice to opposite party and arguments on temporary injunction (Order 39 Rule 1 & 2 CPC).',
        },
      ],
      documents: [
        {
          id: 'doc-1',
          label: 'Aadhaar / ID Proof',
          status: 'verified',
          fileName: 'harish_aadhaar.pdf',
          uploadedAt: '2026-11-20',
        },
        {
          id: 'doc-2',
          label: 'Property Registry / Sale Deed',
          status: 'verified',
          fileName: 'sale_deed_1998.pdf',
          uploadedAt: '2026-11-21',
        },
        {
          id: 'doc-3',
          label: 'Latest Jamabandi / Mutation',
          status: 'uploaded',
          fileName: 'jamabandi_2026.jpg',
          uploadedAt: '2026-12-01',
        },
        {
          id: 'doc-4',
          label: 'Signed Vakalatnama',
          status: 'pending',
          fileName: '',
          uploadedAt: '',
        },
      ],
      billing: [
        {
          id: 'bill-1',
          label: 'Drafting & Court Filing Fee',
          amount: 5500,
          status: 'paid',
          date: '2026-11-24',
        },
        {
          id: 'bill-2',
          label: 'Interim Stay Arguments Stage',
          amount: 3500,
          status: 'pending',
          date: '2026-12-12',
        },
      ],
    },
  ],
};

function cloneSeed() {
  return JSON.parse(JSON.stringify(SEED_DATA));
}

function getStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function normalizePartyText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const GENERIC_PARTIES = new Set([
  'state',
  'state of haryana',
  'police',
  'haryana police',
  'union of india',
  'sho',
  'station house officer',
]);

const STOP_TOKENS = new Set([
  'and',
  'the',
  'sons',
  'others',
  'ors',
  'etc',
  'kumar',
  'singh',
  'yadav',
  'sharma',
  'devi',
  'lal',
  'ram',
  'shri',
  'smt',
  'mrs',
  'mr',
  'state',
  'haryana',
]);

function extractMeaningfulTokens(normalized) {
  return normalized
    .split(' ')
    .filter((t) => t.length >= 3 && !STOP_TOKENS.has(t));
}

function matchPartyNames(queryRaw, existingRaw) {
  const query = normalizePartyText(queryRaw);
  const existing = normalizePartyText(existingRaw);
  if (query.length < 3 || existing.length < 3) return false;
  if (GENERIC_PARTIES.has(query) || GENERIC_PARTIES.has(existing)) return false;

  if (existing === query || existing.includes(query) || query.includes(existing)) {
    return true;
  }

  const queryTokens = extractMeaningfulTokens(query);
  const existingTokens = extractMeaningfulTokens(existing);
  if (queryTokens.length === 0 || existingTokens.length === 0) return false;

  return queryTokens.some((tok) =>
    existingTokens.some((et) => et === tok || (tok.length >= 4 && et.includes(tok)))
  );
}

/**
 * Checks whether a prospective opposingParty (or clientName) conflicts with existing cases.
 * Supports both:
 *   detectConflict(opposingParty, casesArray)
 *   detectConflict(opposingParty, clientName, casesArray?)
 */
export function detectConflict(opposingParty, clientNameOrCases = '', maybeCases) {
  let clientName = '';
  let cases = [];

  if (Array.isArray(clientNameOrCases)) {
    cases = clientNameOrCases;
  } else {
    clientName = String(clientNameOrCases || '');
    cases = Array.isArray(maybeCases) ? maybeCases : loadPlatformData().cases;
  }

  const oppNorm = normalizePartyText(opposingParty);
  const clientNorm = normalizePartyText(clientName);

  for (const c of cases) {
    if (oppNorm.length >= 3 && !GENERIC_PARTIES.has(oppNorm)) {
      if (c.clientName && matchPartyNames(oppNorm, c.clientName)) {
        return {
          conflict: true,
          caseId: c.id,
          matchedParty: c.clientName,
          caseTitle: c.title,
          reason: 'Opposing party matches existing client',
        };
      }
      if (c.opposingParty && matchPartyNames(oppNorm, c.opposingParty)) {
        return {
          conflict: true,
          caseId: c.id,
          matchedParty: c.opposingParty,
          caseTitle: c.title,
          reason: 'Opposing party appears in an active case',
        };
      }
    }

    if (clientNorm.length >= 3 && !GENERIC_PARTIES.has(clientNorm)) {
      if (c.opposingParty && matchPartyNames(clientNorm, c.opposingParty)) {
        return {
          conflict: true,
          caseId: c.id,
          matchedParty: c.opposingParty,
          caseTitle: c.title,
          reason: 'Prospective client is an opposing party in an active case',
        };
      }
    }
  }

  return null;
}

export function loadPlatformData() {
  const storage = getStorage();
  if (!storage) return cloneSeed();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return cloneSeed();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.leads) || !Array.isArray(parsed.cases)) {
      return cloneSeed();
    }
    return parsed;
  } catch {
    return cloneSeed();
  }
}

export function savePlatformData(data) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore storage quota errors */
  }
}

export function createLeadRecord(dataOrPayload, maybePayload) {
  const hasExplicitData = maybePayload !== undefined;
  const data = hasExplicitData ? dataOrPayload : loadPlatformData();
  const payload = hasExplicitData ? maybePayload : dataOrPayload;

  const conflict = detectConflict(payload.opposingParty, payload.name, data.cases);
  const lead = {
    id: payload.ref || `AKY-${Math.floor(1000 + Math.random() * 9000)}`,
    clientName: payload.name,
    phone: payload.phone,
    city: payload.city || 'Rewari',
    practiceAreaId: payload.practiceAreaId || 'civil-litigation',
    practiceArea: payload.matter || 'General Legal Matter',
    opposingParty: payload.opposingParty || '',
    urgency: payload.urgency || 'normal',
    mode: payload.mode || 'chamber',
    fee: payload.mode === 'phone' ? '₹99' : 'Free',
    date: payload.date || '',
    slotLabel: payload.slotLabel || '',
    utr: payload.utr || 'N/A',
    summary: payload.note || `${payload.matter || 'Legal'} consultation requested.`,
    status: conflict ? 'conflict_flagged' : 'new',
    conflictMatch: conflict,
    createdAt: new Date().toISOString(),
  };

  const next = {
    ...data,
    leads: [lead, ...data.leads.filter((l) => l.id !== lead.id)],
  };
  savePlatformData(next);
  return { data: next, lead };
}

export function declineLead(data, leadId) {
  const next = {
    ...data,
    leads: data.leads.map((l) => (l.id === leadId ? { ...l, status: 'declined' } : l)),
  };
  savePlatformData(next);
  return next;
}

export function convertLeadToCase(data, leadId) {
  const lead = data.leads.find((l) => l.id === leadId);
  if (!lead) return data;

  const checklistLabels = DEFAULT_DOC_CHECKLIST[lead.practiceAreaId] || [
    'Aadhaar / ID Proof',
    'Case Papers / Notice',
    'Signed Vakalatnama',
  ];

  const newCase = {
    id: lead.id,
    clientName: lead.clientName,
    phone: lead.phone,
    title: `${lead.practiceArea} Matter — ${lead.clientName}`,
    practiceArea: lead.practiceArea,
    courtName: 'District & Sessions Court, Rewari',
    courtRoom: 'Chamber No. 415 · Initial Review',
    cnrNumber: 'Pending Filing',
    stage: 'Consultation Completed',
    nextHearingDate: lead.date,
    opposingParty: lead.opposingParty || 'To be confirmed',
    opposingCounsel: 'Not yet recorded',
    latestClientNote:
      'Consultation registered. Please upload the requested documents in your Client Portal.',
    hearings: [
      {
        id: `${lead.id}-hr-1`,
        date: lead.date || new Date().toISOString().slice(0, 10),
        courtRoom: 'Chamber No. 415, District Court Rewari',
        stage: 'Consultation Completed',
        notes: lead.summary || 'Initial legal consultation scheduled.',
      },
    ],
    documents: checklistLabels.map((label, idx) => ({
      id: `${lead.id}-doc-${idx + 1}`,
      label,
      status: 'pending',
      fileName: '',
      uploadedAt: '',
    })),
    billing: [],
  };

  const next = {
    leads: data.leads.map((l) => (l.id === leadId ? { ...l, status: 'converted' } : l)),
    cases: [newCase, ...data.cases.filter((c) => c.id !== lead.id)],
  };
  savePlatformData(next);
  return next;
}

export function updateCaseStage(data, caseId, updates = {}) {
  const next = {
    ...data,
    cases: data.cases.map((c) => {
      if (c.id !== caseId) return c;
      return {
        ...c,
        ...(updates.stage !== undefined ? { stage: updates.stage } : {}),
        ...(updates.nextHearingDate !== undefined ? { nextHearingDate: updates.nextHearingDate } : {}),
        ...(updates.courtName !== undefined ? { courtName: updates.courtName } : {}),
        ...(updates.courtRoom !== undefined ? { courtRoom: updates.courtRoom } : {}),
        ...(updates.cnrNumber !== undefined ? { cnrNumber: updates.cnrNumber } : {}),
        ...(updates.opposingCounsel !== undefined ? { opposingCounsel: updates.opposingCounsel } : {}),
        ...(updates.latestClientNote !== undefined ? { latestClientNote: updates.latestClientNote } : {}),
      };
    }),
  };
  savePlatformData(next);
  return next;
}

export function addCaseHearing(data, caseId, hearing) {
  const entry = {
    id: `hr-${Date.now()}`,
    date: hearing.date || new Date().toISOString().slice(0, 10),
    courtRoom: hearing.courtRoom || 'District Court Complex, Rewari',
    stage: hearing.stage || 'Next Hearing Date',
    notes: hearing.notes || '',
  };

  const next = {
    ...data,
    cases: data.cases.map((c) => {
      if (c.id !== caseId) return c;
      return {
        ...c,
        stage: hearing.stage || c.stage,
        nextHearingDate: hearing.date || c.nextHearingDate,
        courtRoom: hearing.courtRoom || c.courtRoom,
        latestClientNote: hearing.notes || c.latestClientNote,
        hearings: [...(c.hearings || []), entry],
      };
    }),
  };
  savePlatformData(next);
  return next;
}

export function verifyDocument(data, caseId, docId, status = 'verified') {
  const next = {
    ...data,
    cases: data.cases.map((c) => {
      if (c.id !== caseId) return c;
      return {
        ...c,
        documents: (c.documents || []).map((doc) =>
          doc.id === docId ? { ...doc, status } : doc
        ),
      };
    }),
  };
  savePlatformData(next);
  return next;
}

export function uploadClientDocMetadata(data, caseId, docId, fileName, customLabel = '') {
  const cleanFile = String(fileName || '').trim();
  if (!cleanFile) return data;
  const today = new Date().toISOString().slice(0, 10);

  const next = {
    ...data,
    cases: data.cases.map((c) => {
      if (c.id !== caseId) return c;
      const docs = c.documents || [];
      if (docId && docs.some((d) => d.id === docId)) {
        return {
          ...c,
          documents: docs.map((d) =>
            d.id === docId
              ? { ...d, status: 'uploaded', fileName: cleanFile, uploadedAt: today }
              : d
          ),
        };
      }
      return {
        ...c,
        documents: [
          ...docs,
          {
            id: `doc-${Date.now()}`,
            label: customLabel.trim() || 'Additional Case Paper',
            status: 'uploaded',
            fileName: cleanFile,
            uploadedAt: today,
          },
        ],
      };
    }),
  };
  savePlatformData(next);
  return next;
}

export function findClientCase(data, identifier) {
  const raw = String(identifier || '').trim();
  if (!raw) return null;
  const upper = raw.toUpperCase();
  const mobile = validateIndianMobile(raw);

  return (
    (data.cases || []).find((c) => {
      if (c.id.toUpperCase() === upper) return true;
      if (mobile.valid && validateIndianMobile(c.phone).normalized === mobile.normalized) {
        return true;
      }
      return false;
    }) || null
  );
}

export function generateUpiFeeLink({
  amount,
  note = 'Legal Consultation / Stage Fee',
  caseId = '',
  clientName = '',
  upiId = LAWYER.upiId,
  payeeName = LAWYER.name,
}) {
  const numericAmount = Number(amount);
  const safeAmount = Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 500;
  const fullNote = caseId ? `${note} (${caseId})` : note;
  const uri = buildUpiUri({
    upiId,
    payeeName,
    amount: safeAmount,
    note: fullNote,
  });

  const message = [
    clientName ? `Namaste ${clientName} ji,` : 'Namaste,',
    `Payment details from ${LAWYER.name} (${LAWYER.chamber}, District Court Rewari):`,
    ``,
    caseId ? `• Case Ref: ${caseId}` : null,
    `• Purpose: ${note}`,
    `• Amount: ₹${safeAmount}`,
    `• UPI ID: ${upiId}`,
    `• 1-Tap UPI Link: ${uri}`,
    ``,
    `Kindly share the 12-digit UTR / payment screenshot after completion.`,
  ]
    .filter((line) => line !== null)
    .join('\n');

  return {
    uri,
    message,
    amount: safeAmount,
    upiId,
    note: fullNote,
  };
}

export function getAdminPin() {
  const storage = getStorage();
  if (!storage) return ADMIN_PIN;
  try {
    const saved = storage.getItem(PIN_STORAGE_KEY);
    return saved && /^\d{4,6}$/.test(saved) ? saved : ADMIN_PIN;
  } catch {
    return ADMIN_PIN;
  }
}

export function setAdminPin(newPin) {
  const clean = String(newPin || '').replace(/\D/g, '');
  if (clean.length < 4 || clean.length > 6) {
    return { ok: false, error: 'PIN must be 4 to 6 digits.' };
  }
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(PIN_STORAGE_KEY, clean);
    } catch {
      return { ok: false, error: 'Unable to save PIN on this device.' };
    }
  }
  return { ok: true, pin: clean };
}

export function addDirectCase(data, payload) {
  const id =
    String(payload.id || '').trim().toUpperCase() ||
    `AKY-${Math.floor(1000 + Math.random() * 9000)}`;
  const today = new Date().toISOString().slice(0, 10);
  const checklistLabels = DEFAULT_DOC_CHECKLIST[payload.practiceAreaId] || [
    'Aadhaar / ID Proof',
    'Case Papers / Notice',
    'Signed Vakalatnama',
  ];

  const agreedFee = Number(payload.agreedFee || 0);
  const paidFee = Number(payload.paidFee || 0);
  const billing = [];
  if (paidFee > 0) {
    billing.push({
      id: `bill-${Date.now()}-1`,
      label: 'Initial Retainer / Filing Fee',
      amount: paidFee,
      status: 'paid',
      mode: payload.paymentMode || 'Cash',
      date: today,
    });
  }
  if (agreedFee > paidFee) {
    billing.push({
      id: `bill-${Date.now()}-2`,
      label: 'Remaining Case Fee Balance',
      amount: agreedFee - paidFee,
      status: 'pending',
      mode: 'UPI',
      date: payload.nextHearingDate || today,
    });
  }

  const newCase = {
    id,
    clientName: String(payload.clientName || '').trim(),
    phone: String(payload.phone || '').replace(/\D/g, '').slice(-10),
    title:
      String(payload.title || '').trim() ||
      `${payload.practiceArea || 'Legal'} Matter — ${String(payload.clientName || '').trim()}`,
    practiceArea: payload.practiceArea || 'Civil Litigation',
    courtName: payload.courtName || COURT_COMPLEXES[0],
    courtRoom: String(payload.courtRoom || '').trim() || 'District Court Complex, Rewari',
    cnrNumber: String(payload.cnrNumber || '').trim() || 'Pending Filing',
    stage: payload.stage || 'Filed in Court',
    nextHearingDate: payload.nextHearingDate || today,
    opposingParty: String(payload.opposingParty || '').trim() || 'To be confirmed',
    opposingCounsel: String(payload.opposingCounsel || '').trim() || 'Not recorded',
    latestClientNote:
      String(payload.notes || '').trim() ||
      'Case registered in Chamber No. 415 Court Diary.',
    hearings: [
      {
        id: `${id}-hr-1`,
        date: payload.nextHearingDate || today,
        courtRoom: String(payload.courtRoom || '').trim() || payload.courtName || COURT_COMPLEXES[0],
        stage: payload.stage || 'Filed in Court',
        notes: String(payload.notes || '').trim() || 'Initial hearing date scheduled.',
      },
    ],
    documents: checklistLabels.map((label, idx) => ({
      id: `${id}-doc-${idx + 1}`,
      label,
      status: 'pending',
      fileName: '',
      uploadedAt: '',
    })),
    billing,
  };

  const next = {
    ...data,
    cases: [newCase, ...(data.cases || []).filter((c) => c.id !== newCase.id)],
  };
  savePlatformData(next);
  return { data: next, created: newCase };
}

export function deleteCase(data, caseId) {
  const next = {
    ...data,
    cases: (data.cases || []).filter((c) => c.id !== caseId),
  };
  savePlatformData(next);
  return next;
}

export function addCasePayment(data, caseId, payment) {
  const amount = Number(payment.amount);
  if (!Number.isFinite(amount) || amount <= 0) return data;
  const entry = {
    id: `bill-${Date.now()}`,
    label: String(payment.label || '').trim() || 'Stage / Appearance Fee',
    amount,
    status: payment.status === 'paid' ? 'paid' : 'pending',
    mode: payment.mode || 'UPI',
    date: payment.date || new Date().toISOString().slice(0, 10),
  };
  const next = {
    ...data,
    cases: (data.cases || []).map((c) =>
      c.id === caseId ? { ...c, billing: [entry, ...(c.billing || [])] } : c
    ),
  };
  savePlatformData(next);
  return next;
}

export function togglePaymentStatus(data, caseId, billId) {
  const next = {
    ...data,
    cases: (data.cases || []).map((c) => {
      if (c.id !== caseId) return c;
      return {
        ...c,
        billing: (c.billing || []).map((b) =>
          b.id === billId
            ? { ...b, status: b.status === 'paid' ? 'pending' : 'paid' }
            : b
        ),
      };
    }),
  };
  savePlatformData(next);
  return next;
}

export function exportChamberBackup(data) {
  return JSON.stringify(
    {
      app: 'Chamber 415 — Adv. Ashok Kumar Yadav',
      version: 2,
      exportedAt: new Date().toISOString(),
      leads: data.leads || [],
      cases: data.cases || [],
    },
    null,
    2
  );
}

export function importChamberBackup(jsonText) {
  try {
    const parsed = JSON.parse(String(jsonText || ''));
    if (!parsed || !Array.isArray(parsed.leads) || !Array.isArray(parsed.cases)) {
      return { ok: false, error: 'Invalid backup file format.' };
    }
    const next = { leads: parsed.leads, cases: parsed.cases };
    savePlatformData(next);
    return { ok: true, data: next };
  } catch {
    return { ok: false, error: 'Could not read JSON backup file.' };
  }
}

export function clearDemoData() {
  const empty = { leads: [], cases: [] };
  savePlatformData(empty);
  return empty;
}
