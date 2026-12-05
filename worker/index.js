const DATA_KEY = 'chamber:data';
const PIN_KEY = 'chamber:pin';
const DEFAULT_PIN = '4150';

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
  'and', 'the', 'sons', 'others', 'ors', 'etc',
  'kumar', 'singh', 'yadav', 'sharma', 'devi', 'lal', 'ram',
  'shri', 'smt', 'mrs', 'mr', 'state', 'haryana',
]);

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function normalizePhone10(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(-10);
}

function normalizePartyText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTokens(norm) {
  return norm.split(' ').filter((t) => t.length >= 3 && !STOP_TOKENS.has(t));
}

function matchPartyNames(qRaw, eRaw) {
  const q = normalizePartyText(qRaw);
  const e = normalizePartyText(eRaw);
  if (q.length < 3 || e.length < 3) return false;
  if (GENERIC_PARTIES.has(q) || GENERIC_PARTIES.has(e)) return false;
  if (e === q || e.includes(q) || q.includes(e)) return true;
  const qt = extractTokens(q);
  const et = extractTokens(e);
  if (!qt.length || !et.length) return false;
  return qt.some((tok) => et.some((x) => x === tok || (tok.length >= 4 && x.includes(tok))));
}

function detectConflictServer(opposingParty, clientName, cases) {
  const opp = normalizePartyText(opposingParty);
  const cli = normalizePartyText(clientName);
  for (const c of cases || []) {
    if (opp.length >= 3 && !GENERIC_PARTIES.has(opp)) {
      if (c.clientName && matchPartyNames(opp, c.clientName)) {
        return {
          conflict: true,
          caseId: c.id,
          matchedParty: c.clientName,
          caseTitle: c.title,
          reason: 'Opposing party matches existing client',
        };
      }
      if (c.opposingParty && matchPartyNames(opp, c.opposingParty)) {
        return {
          conflict: true,
          caseId: c.id,
          matchedParty: c.opposingParty,
          caseTitle: c.title,
          reason: 'Opposing party appears in an active case',
        };
      }
    }
    if (cli.length >= 3 && !GENERIC_PARTIES.has(cli)) {
      if (c.opposingParty && matchPartyNames(cli, c.opposingParty)) {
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

async function readChamberData(env) {
  if (!env.CHAMBER_DB) return { leads: [], cases: [], updatedAt: null };
  const raw = await env.CHAMBER_DB.get(DATA_KEY);
  if (!raw) return { leads: [], cases: [], updatedAt: null };
  try {
    const parsed = JSON.parse(raw);
    return {
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      cases: Array.isArray(parsed.cases) ? parsed.cases : [],
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return { leads: [], cases: [], updatedAt: null };
  }
}

async function writeChamberData(env, data) {
  const payload = {
    leads: Array.isArray(data.leads) ? data.leads : [],
    cases: Array.isArray(data.cases) ? data.cases : [],
    updatedAt: new Date().toISOString(),
  };
  await env.CHAMBER_DB.put(DATA_KEY, JSON.stringify(payload));
  return payload;
}

async function getStoredPin(env) {
  if (!env.CHAMBER_DB) return DEFAULT_PIN;
  const saved = await env.CHAMBER_DB.get(PIN_KEY);
  return saved && /^\d{4,6}$/.test(saved) ? saved : DEFAULT_PIN;
}

async function verifyAdminPin(request, env) {
  const provided = String(request.headers.get('X-Chamber-Pin') || '').trim();
  const expected = await getStoredPin(env);
  return provided.length >= 4 && provided === expected;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    if (!env.CHAMBER_DB) {
      return jsonResponse({ ok: false, error: 'Cloud database binding unavailable' }, 503);
    }

    try {
      // 1. Health check
      if (pathname === '/api/health' && request.method === 'GET') {
        return jsonResponse({ ok: true, cloud: true });
      }

      // 2. Public booking lead intake (silent conflict screening, zero data leak)
      if (pathname === '/api/leads' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        if (!body || !body.name || !body.phone) {
          return jsonResponse({ ok: false, error: 'Missing required fields' }, 400);
        }
        const data = await readChamberData(env);
        const phone10 = normalizePhone10(body.phone);
        const conflict = detectConflictServer(body.opposingParty, body.name, data.cases);
        const lead = {
          id: body.ref || `AKY-${Math.floor(1000 + Math.random() * 9000)}`,
          clientName: String(body.name).trim(),
          phone: phone10,
          city: String(body.city || 'Rewari').trim(),
          practiceAreaId: body.practiceAreaId || 'civil-litigation',
          practiceArea: body.matter || 'General Legal Matter',
          opposingParty: String(body.opposingParty || '').trim(),
          urgency: body.urgency || 'normal',
          mode: body.mode || 'chamber',
          fee: body.mode === 'phone' ? '₹99' : 'Free',
          date: body.date || '',
          slotLabel: body.slotLabel || '',
          utr: body.utr || 'N/A',
          summary: String(body.note || `${body.matter || 'Legal'} consultation requested.`).trim(),
          status: conflict ? 'conflict_flagged' : 'new',
          conflictMatch: conflict,
          createdAt: new Date().toISOString(),
        };
        await writeChamberData(env, {
          ...data,
          leads: [lead, ...data.leads.filter((l) => l.id !== lead.id)],
        });
        return jsonResponse({ ok: true, id: lead.id }, 201);
      }

      // 3. Public Client Portal lookup (verified by last 4 digits of registered mobile)
      if (pathname === '/api/portal/lookup' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        const rawQuery = String(body?.identifier || '').trim();
        const code = String(body?.code || '').replace(/\D/g, '');
        if (!rawQuery || code.length !== 4) {
          return jsonResponse({ ok: false, error: 'Invalid credentials' }, 400);
        }

        const data = await readChamberData(env);
        const upper = rawQuery.toUpperCase();
        const queryPhone = normalizePhone10(rawQuery);

        const matchedCase = data.cases.find((c) => {
          if (String(c.id || '').toUpperCase() === upper) return true;
          if (queryPhone.length === 10 && normalizePhone10(c.phone) === queryPhone) return true;
          return false;
        });

        if (matchedCase) {
          const expectedCode =
            matchedCase.accessCode && /^\d{4}$/.test(String(matchedCase.accessCode))
              ? String(matchedCase.accessCode)
              : normalizePhone10(matchedCase.phone).slice(-4);
          if (expectedCode && code !== expectedCode) {
            return jsonResponse({ ok: false, error: 'code_mismatch' }, 401);
          }
          return jsonResponse({ ok: true, type: 'case', record: matchedCase });
        }

        // Pending leads require exact Case Ref ID + last 4 digits of registered mobile (blocks phone-only snooping)
        const matchedLead = data.leads.find((l) => String(l.id || '').toUpperCase() === upper);

        if (matchedLead) {
          const regLast4 = normalizePhone10(matchedLead.phone).slice(-4);
          if (regLast4 && code !== regLast4) {
            return jsonResponse({ ok: false, error: 'code_mismatch' }, 401);
          }
          // Strip internal conflict details before returning to client
          const { conflictMatch: _ignored, ...safeLead } = matchedLead;
          return jsonResponse({ ok: true, type: 'lead', record: safeLead });
        }

        return jsonResponse({ ok: false, error: 'not_found' }, 404);
      }

      // 4. Client Portal document metadata upload
      if (pathname === '/api/portal/doc' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        const caseId = String(body?.caseId || '').trim().toUpperCase();
        const code = String(body?.code || '').replace(/\D/g, '');
        const fileName = String(body?.fileName || '').trim();
        if (!caseId || code.length !== 4 || !fileName) {
          return jsonResponse({ ok: false, error: 'Invalid request' }, 400);
        }

        const data = await readChamberData(env);
        const target = data.cases.find((c) => String(c.id || '').toUpperCase() === caseId);
        if (!target) return jsonResponse({ ok: false, error: 'not_found' }, 404);

        const expectedCode =
          target.accessCode && /^\d{4}$/.test(String(target.accessCode))
            ? String(target.accessCode)
            : normalizePhone10(target.phone).slice(-4);
        if (expectedCode && code !== expectedCode) {
          return jsonResponse({ ok: false, error: 'code_mismatch' }, 401);
        }

        const today = new Date().toISOString().slice(0, 10);
        const docs = target.documents || [];
        let updatedDocs;
        if (body.docId && docs.some((d) => d.id === body.docId)) {
          updatedDocs = docs.map((d) =>
            d.id === body.docId
              ? { ...d, status: 'uploaded', fileName, uploadedAt: today }
              : d
          );
        } else {
          updatedDocs = [
            ...docs,
            {
              id: `doc-${Date.now()}`,
              label: String(body.customLabel || '').trim() || 'Additional Case Paper',
              status: 'uploaded',
              fileName,
              uploadedAt: today,
            },
          ];
        }

        const updatedCase = { ...target, documents: updatedDocs };
        await writeChamberData(env, {
          ...data,
          cases: data.cases.map((c) => (c.id === target.id ? updatedCase : c)),
        });
        return jsonResponse({ ok: true, record: updatedCase });
      }

      // 5. Admin GET all leads & cases (PIN protected)
      if (pathname === '/api/admin/data' && request.method === 'GET') {
        if (!(await verifyAdminPin(request, env))) {
          return jsonResponse({ ok: false, error: 'Invalid PIN' }, 401);
        }
        const data = await readChamberData(env);
        return jsonResponse({ ok: true, ...data });
      }

      // 6. Admin PUT full leads & cases sync (PIN protected)
      if (pathname === '/api/admin/data' && request.method === 'PUT') {
        if (!(await verifyAdminPin(request, env))) {
          return jsonResponse({ ok: false, error: 'Invalid PIN' }, 401);
        }
        const body = await request.json().catch(() => null);
        if (!body || !Array.isArray(body.leads) || !Array.isArray(body.cases)) {
          return jsonResponse({ ok: false, error: 'Invalid payload' }, 400);
        }
        const saved = await writeChamberData(env, body);
        return jsonResponse({ ok: true, updatedAt: saved.updatedAt });
      }

      // 7. Admin POST change Chamber PIN (PIN protected)
      if (pathname === '/api/admin/pin' && request.method === 'POST') {
        if (!(await verifyAdminPin(request, env))) {
          return jsonResponse({ ok: false, error: 'Invalid PIN' }, 401);
        }
        const body = await request.json().catch(() => null);
        const newPin = String(body?.newPin || '').replace(/\D/g, '');
        if (newPin.length < 4 || newPin.length > 6) {
          return jsonResponse({ ok: false, error: 'PIN must be 4 to 6 digits' }, 400);
        }
        await env.CHAMBER_DB.put(PIN_KEY, newPin);
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ ok: false, error: 'Not found' }, 404);
    } catch {
      return jsonResponse({ ok: false, error: 'Internal server error' }, 500);
    }
  },
};
