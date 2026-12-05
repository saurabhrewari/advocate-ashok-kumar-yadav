import { LAWYER } from '../data/legalData.js';

function escapeIcsText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Generates an RFC 5545 .ics calendar file with 24h and 1h reminders (VALARM)
 * for a booked consultation in IST (Asia/Kolkata).
 */
export function generateConsultationIcs({
  ref,
  mode,
  matter,
  date,
  slotId,
  clientName,
}) {
  const slotHours = {
    morning: { start: '100000', end: '110000' },
    afternoon: { start: '140000', end: '150000' },
    evening: { start: '170000', end: '173000' },
  };
  const hours = slotHours[slotId] || slotHours.morning;
  const compactDate = String(date || '').replace(/-/g, '');
  const dtStart = `${compactDate}T${hours.start}`;
  const dtEnd = `${compactDate}T${hours.end}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const summary =
    mode === 'phone'
      ? `Phone Legal Consultation – ${LAWYER.name} (${ref})`
      : `Chamber 415 Visit – ${LAWYER.name} (${ref})`;

  const chamberLocation = `${LAWYER.chamber}, ${LAWYER.block}, ${LAWYER.court}, ${LAWYER.state}`;
  const location =
    mode === 'phone'
      ? `Phone Callback · ${LAWYER.chamber}, District Court Rewari`
      : chamberLocation;

  const descriptionLines = [
    `Booking Reference: ${ref}`,
    `Client: ${clientName}`,
    `Legal Matter: ${matter}`,
    mode === 'phone'
      ? 'Fee: Rs. 99 (Verified Phone Callback)'
      : 'Fee: Free Initial Chamber Discussion. Please bring photocopies of relevant documents.',
    `Chamber: ${chamberLocation}`,
  ];

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Advocate Ashok Kumar Yadav//Rewari Legal Platform//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ref}@advashokkumaryadav.in`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Asia/Kolkata:${dtStart}`,
    `DTEND;TZID=Asia/Kolkata:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT24H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Reminder (24h): ${summary}`)}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Reminder (1h): ${summary}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadIcsFile(params) {
  const ics = generateConsultationIcs(params);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Advocate-Ashok-${params.ref || 'Consultation'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Formats a polite WhatsApp click-to-chat URL for 1-click lawyer-to-client notifications.
 */
export function buildClientWhatsAppUrl(phone, text) {
  const digits = String(phone || '').replace(/\D/g, '');
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function buildCaseUpdateMessage(caseItem) {
  return [
    `Namaste ${caseItem.clientName} ji,`,
    `Update from ${LAWYER.name} (${LAWYER.chamber}, District Court Rewari):`,
    ``,
    `• Case: ${caseItem.title} (${caseItem.id})`,
    `• Court: ${caseItem.courtName}`,
    caseItem.courtRoom ? `• Court Room: ${caseItem.courtRoom}` : null,
    caseItem.cnrNumber ? `• CNR No.: ${caseItem.cnrNumber}` : null,
    `• Current Stage: ${caseItem.stage}`,
    caseItem.nextHearingDate ? `• Next Hearing Date: ${caseItem.nextHearingDate}` : null,
    caseItem.latestClientNote ? `• Advocate Note: ${caseItem.latestClientNote}` : null,
    ``,
    `Track live updates & documents anytime at https://advashokkumaryadav.in/#portal`,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export function buildConflictDeclineMessage(lead) {
  return [
    `Namaste ${lead.clientName} ji,`,
    `Thank you for contacting ${LAWYER.name}'s chamber (Ref: ${lead.id}).`,
    `After reviewing the matter details, we are unable to take up this matter at this time due to professional/conflict-of-interest rules under the Bar Council of India.`,
    `We wish you the very best in resolving your matter.`,
  ].join('\n\n');
}
