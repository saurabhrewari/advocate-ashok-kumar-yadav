import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  detectConflict,
  loadPlatformData,
  addDirectCase,
  addCasePayment,
  togglePaymentStatus,
  createLeadRecord,
  convertLeadToCase,
  findClientCase,
  generateUpiFeeLink,
  exportChamberBackup,
  importChamberBackup,
  setCasePortalAccess,
  encodeClientInviteToken,
  decodeClientInviteToken,
  buildClientPortalInviteUrl,
} from '../src/services/platformStore.js';
import {
  generateConsultationIcs,
  buildClientWhatsAppUrl,
  buildCaseUpdateMessage,
} from '../src/lib/notifications.js';
import {
  isSunday,
  isSlotElapsed,
  getAvailableSlots,
  getNextValidBooking,
  validateIndianMobile,
  validateUpiUtr,
  buildUpiUri,
} from '../src/utils/bookingHelpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

test('detectConflict: exact match, case-insensitive, partial/normalized match, and non-match', () => {
  const cases = [
    {
      id: 'AKY-415-DEMO',
      clientName: 'Harish Yadav',
      opposingParty: 'Mahesh Kumar & Sons',
      title: 'Ancestral Land Partition & Stay Suit',
    },
  ];

  // Exact match against existing client
  const exact = detectConflict('Harish Yadav', '', cases);
  assert.ok(exact && exact.conflict === true);
  assert.equal(exact.caseId, 'AKY-415-DEMO');
  assert.equal(exact.matchedParty, 'Harish Yadav');

  // Case-insensitive match
  const caseInsensitive = detectConflict('  hArIsH   yAdAv ', '', cases);
  assert.ok(caseInsensitive && caseInsensitive.conflict === true);
  assert.equal(caseInsensitive.caseId, 'AKY-415-DEMO');

  // Partial / normalized match (punctuation stripped, meaningful token matched)
  const partial = detectConflict('Shri Harish (Rewari)', '', cases);
  assert.ok(partial && partial.conflict === true);
  assert.equal(partial.caseId, 'AKY-415-DEMO');

  // Opposing party matches active case opposing party
  const oppMatch = detectConflict('Mahesh Kumar', '', cases);
  assert.ok(oppMatch && oppMatch.conflict === true);
  assert.equal(oppMatch.caseId, 'AKY-415-DEMO');

  // Prospective client is opposing party in active case
  const reverseMatch = detectConflict('Unrelated Person', 'Mahesh Kumar & Sons', cases);
  assert.ok(reverseMatch && reverseMatch.conflict === true);
  assert.equal(reverseMatch.caseId, 'AKY-415-DEMO');

  // Generic state/police parties must NOT false-positive
  const genericState = detectConflict('State of Haryana', 'Vikram Singh', cases);
  assert.equal(genericState, null);

  // Non-match
  const nonMatch = detectConflict('Rajender Chauhan', 'Deepak Rao', cases);
  assert.equal(nonMatch, null);
});

test('IST date & slot rollover: Sunday blocked, past slots today blocked, Mon–Sat valid', () => {
  // 2026-12-06 is a Sunday
  assert.equal(isSunday('2026-12-06'), true);
  assert.equal(isSunday('2026-12-07'), false); // Monday
  assert.equal(isSunday('2026-12-05'), false); // Saturday

  // Sunday has zero available slots for both chamber and phone
  const satMorning = new Date(2026, 11, 5, 9, 0, 0); // Sat Dec 5, 2026 09:00
  assert.deepEqual(getAvailableSlots('chamber', '2026-12-06', satMorning), []);
  assert.deepEqual(getAvailableSlots('phone', '2026-12-06', satMorning), []);

  // Saturday at 14:30: morning (endHour 13) is elapsed, afternoon (endHour 16) is still allowed
  const satAfternoon = new Date(2026, 11, 5, 14, 30, 0);
  const chamberSlotsSat = getAvailableSlots('chamber', '2026-12-05', satAfternoon);
  assert.deepEqual(
    chamberSlotsSat.map((s) => s.id),
    ['afternoon']
  );

  // Saturday at 16:05: all chamber slots today elapsed -> next valid booking skips Sunday Dec 6 to Monday Dec 7
  const satLate = new Date(2026, 11, 5, 16, 5, 0);
  assert.deepEqual(getAvailableSlots('chamber', '2026-12-05', satLate), []);
  const nextChamber = getNextValidBooking('chamber', satLate);
  assert.equal(nextChamber.date, '2026-12-07');
  assert.equal(nextChamber.slot, 'morning');

  // Phone mode at 16:05 Saturday still has evening slot (17–19, endHour 19)
  const phoneSlotsSat = getAvailableSlots('phone', '2026-12-05', satLate);
  assert.deepEqual(
    phoneSlotsSat.map((s) => s.id),
    ['evening']
  );

  // Valid Mon–Sat morning slot allowed
  const monEarly = new Date(2026, 11, 7, 8, 30, 0);
  const monChamber = getAvailableSlots('chamber', '2026-12-07', monEarly);
  assert.deepEqual(
    monChamber.map((s) => s.id),
    ['morning', 'afternoon']
  );
  assert.equal(isSlotElapsed({ endHour: 13 }, '2026-12-07', monEarly), false);
});

test('10-digit Indian mobile validation (incl. +91) & 12-digit UTR validation', () => {
  // Valid Indian mobile formats
  assert.deepEqual(validateIndianMobile('9812000415'), { valid: true, normalized: '9812000415' });
  assert.deepEqual(validateIndianMobile('+91 98120 00415'), { valid: true, normalized: '9812000415' });
  assert.deepEqual(validateIndianMobile('+91-70151-12345'), { valid: true, normalized: '7015112345' });
  assert.deepEqual(validateIndianMobile('09812000415'), { valid: true, normalized: '9812000415' });

  // Invalid Indian mobile numbers
  assert.equal(validateIndianMobile('5812000415').valid, false); // starts with 5
  assert.equal(validateIndianMobile('981200415').valid, false); // 9 digits
  assert.equal(validateIndianMobile('98120004159').valid, false); // 11 digits not starting with 0
  assert.equal(validateIndianMobile('').valid, false);

  // Valid 12-digit UTR
  assert.deepEqual(validateUpiUtr('434019283746'), { valid: true, normalized: '434019283746' });
  assert.deepEqual(validateUpiUtr('4340 1928 3746'), { valid: true, normalized: '434019283746' });

  // Invalid UTR
  assert.equal(validateUpiUtr('43401928374').valid, false); // 11 digits
  assert.equal(validateUpiUtr('4340192837461').valid, false); // 13 digits
  assert.equal(validateUpiUtr('43401928374A').valid, false); // non-numeric
});

test('RFC 5545 .ics calendar generation: VCALENDAR/VEVENT, 24h & 1h VALARM, Chamber 415 Rewari', () => {
  const ics = generateConsultationIcs({
    ref: 'AKY-9912',
    mode: 'chamber',
    matter: 'Property & Land',
    date: '2026-12-07',
    slotId: 'morning',
    clientName: 'Suresh Rao',
  });

  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /\r\nEND:VCALENDAR$/);
  assert.ok(ics.includes('VERSION:2.0'));
  assert.ok(ics.includes('BEGIN:VEVENT'));
  assert.ok(ics.includes('END:VEVENT'));
  assert.ok(ics.includes('UID:AKY-9912@advashokkumaryadav.in'));
  assert.ok(ics.includes('DTSTART;TZID=Asia/Kolkata:20261207T100000'));
  assert.ok(ics.includes('DTEND;TZID=Asia/Kolkata:20261207T110000'));
  assert.ok(ics.includes('Chamber No. 415'));
  assert.ok(ics.includes('Rewari'));

  // Both 24h and 1h VALARM triggers
  const alarms = ics.match(/BEGIN:VALARM/g) || [];
  assert.equal(alarms.length, 2);
  assert.ok(ics.includes('TRIGGER:-PT24H'));
  assert.ok(ics.includes('TRIGGER:-PT1H'));

  // UPI URI uses %20 (never +)
  const upi = buildUpiUri({
    upiId: 'adv.ashokkumar.rewari@okaxis',
    payeeName: 'Advocate Ashok Kumar Yadav',
    amount: 99,
    note: 'Phone Legal Advice',
  });
  assert.ok(upi.startsWith('upi://pay?'));
  assert.ok(!upi.includes('+'));
  assert.ok(upi.includes('Advocate%20Ashok%20Kumar%20Yadav'));
});

test('Platform store: starts clean (zero demo data), registers real cases, flags conflicts, tracks fees & backup', () => {
  const initial = loadPlatformData();
  assert.deepEqual(initial, { leads: [], cases: [] });

  const { data: withCase, created } = addDirectCase(initial, {
    id: 'AKY-1001',
    clientName: 'Harish Yadav',
    phone: '9812000415',
    title: 'Land Partition Suit',
    practiceAreaId: 'property-land',
    practiceArea: 'Property & Land',
    opposingParty: 'Mahesh Kumar & Sons',
    nextHearingDate: '2026-12-12',
    agreedFee: 9000,
    paidFee: 5500,
  });
  assert.equal(created.id, 'AKY-1001');
  assert.equal(findClientCase(withCase, 'AKY-1001')?.clientName, 'Harish Yadav');
  assert.equal(findClientCase(withCase, '+91 98120 00415')?.id, 'AKY-1001');
  assert.equal(created.billing.length, 2);

  const afterFee = addCasePayment(withCase, 'AKY-1001', {
    label: 'Appearance Fee',
    amount: 1500,
    status: 'pending',
    mode: 'UPI',
  });
  const newBillId = afterFee.cases[0].billing[0].id;
  const afterToggle = togglePaymentStatus(afterFee, 'AKY-1001', newBillId);
  assert.equal(afterToggle.cases[0].billing[0].status, 'paid');

  const { data: afterLead, lead } = createLeadRecord(afterToggle, {
    ref: 'AKY-TEST-1',
    name: 'Test Client',
    phone: '9812099999',
    matter: 'Property & Land',
    opposingParty: 'Harish Yadav',
    urgency: 'urgent',
    mode: 'chamber',
    date: '2026-12-07',
    slotLabel: 'Morning (10 – 1)',
  });
  assert.equal(lead.status, 'conflict_flagged');
  assert.equal(lead.conflictMatch?.caseId, 'AKY-1001');

  const converted = convertLeadToCase(afterLead, 'AKY-TEST-1');
  assert.ok(converted.cases.some((c) => c.id === 'AKY-TEST-1'));

  const backupJson = exportChamberBackup(converted);
  const restored = importChamberBackup(backupJson);
  assert.equal(restored.ok, true);
  assert.equal(restored.data.cases.length, 2);

  const fee = generateUpiFeeLink({ amount: 3500, caseId: 'AKY-1001', clientName: 'Harish Yadav' });
  assert.ok(fee.uri.includes('am=3500'));
  assert.ok(fee.uri.includes('adv.ashokkumar.rewari%40okaxis'));

  const waUrl = buildClientWhatsAppUrl('9812000415', buildCaseUpdateMessage(created));
  assert.ok(waUrl.startsWith('https://wa.me/919812000415?text='));

  // Client App download permission & compact short invite token round-trip
  assert.equal(created.portalAppEnabled, true);
  const inviteUrl = buildClientPortalInviteUrl(created);
  assert.ok(inviteUrl.startsWith('https://advashokkumaryadav.in/#p='));
  assert.ok(inviteUrl.length < 320, `Expected compact invite URL, got length ${inviteUrl.length}`);
  const decoded = decodeClientInviteToken(encodeClientInviteToken(created));
  assert.equal(decoded?.id, 'AKY-1001');
  assert.equal(decoded?.clientName, 'Harish Yadav');
  assert.equal(decoded?.portalAppEnabled, true);

  const locked = setCasePortalAccess(withCase, 'AKY-1001', false);
  assert.equal(locked.cases[0].portalAppEnabled, false);
});

test('index.html JSON-LD: valid JSON, required @graph types, zero phone numbers, zero BCI superlatives', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const match = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  assert.ok(match, 'Expected application/ld+json script block in index.html');

  const jsonRaw = match[1].trim();
  const parsed = JSON.parse(jsonRaw);
  assert.equal(parsed['@context'], 'https://schema.org');
  assert.ok(Array.isArray(parsed['@graph']), 'Expected @graph array in JSON-LD');

  const types = parsed['@graph'].map((node) => node['@type']);
  assert.ok(types.includes('Attorney'), 'Missing Attorney schema');
  assert.ok(types.includes('LegalService'), 'Missing LegalService schema');
  assert.ok(types.includes('FAQPage'), 'Missing FAQPage schema');

  // Zero telephone field or 10-digit Indian phone numbers in JSON-LD or anywhere in index.html
  assert.equal(/"telephone"\s*:/i.test(jsonRaw), false, 'JSON-LD must not contain telephone field');
  assert.equal(/(?:\+91[\s-]?)?[6-9]\d{9}/.test(html), false, 'index.html must not contain a public phone number');

  // Zero BCI Rule 36 superlatives in JSON-LD and meta tags
  const forbiddenPatterns = [
    /\bbest\s+lawyer\b/i,
    /\btop\s+advocate\b/i,
    /\btop\s+lawyer\b/i,
    /#1\b/i,
    /\bno\.?\s*1\b/i,
    /\b100%\s*win\b/i,
    /\bguaranteed\b/i,
    /\bfamous\b/i,
    /\bleading\s+lawyer\b/i,
  ];
  for (const rx of forbiddenPatterns) {
    assert.equal(rx.test(html), false, `BCI Rule 36 superlative found in index.html: ${rx}`);
  }
});
