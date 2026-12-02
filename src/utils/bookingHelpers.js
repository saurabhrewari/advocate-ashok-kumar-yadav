import { TIME_SLOTS } from '../data/legalData.js';

export function formatLocalDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseLocalDate(ymd) {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

export function isSunday(ymd) {
  const dt = parseLocalDate(ymd);
  return dt ? dt.getDay() === 0 : false;
}

export function isSlotElapsed(slot, ymd, now = new Date()) {
  const todayStr = formatLocalDate(now);
  if (!ymd) return false;
  if (ymd < todayStr) return true;
  if (ymd > todayStr) return false;
  return now.getHours() >= slot.endHour;
}

export function getModeSlots(mode) {
  return TIME_SLOTS.filter((s) => s.modes.includes(mode));
}

export function getAvailableSlots(mode, ymd, now = new Date()) {
  if (!ymd || isSunday(ymd)) return [];
  return getModeSlots(mode).filter((s) => !isSlotElapsed(s, ymd, now));
}

export function getNextValidBooking(mode, now = new Date()) {
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i < 14; i++) {
    const ymd = formatLocalDate(cursor);
    const available = getAvailableSlots(mode, ymd, now);
    if (available.length > 0) {
      return { date: ymd, slot: available[0].id };
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return { date: formatLocalDate(now), slot: getModeSlots(mode)[0]?.id || 'morning' };
}

export function nextCourtDay(ymd) {
  const dt = parseLocalDate(ymd);
  if (!dt) return formatLocalDate();
  if (dt.getDay() === 0) {
    dt.setDate(dt.getDate() + 1);
  }
  return formatLocalDate(dt);
}

export function validateIndianMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  let normalized = digits;
  if (digits.length === 12 && digits.startsWith('91')) {
    normalized = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    normalized = digits.slice(1);
  }
  const valid = /^[6-9]\d{9}$/.test(normalized);
  return { valid, normalized };
}

export function validateUpiUtr(raw) {
  const normalized = String(raw || '').replace(/\s+/g, '');
  const valid = /^\d{12}$/.test(normalized);
  return { valid, normalized };
}

export function formatDisplayDate(ymd) {
  const dt = parseLocalDate(ymd);
  if (!dt) return ymd;
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function buildUpiUri({ upiId, payeeName, amount, note }) {
  const query = [
    ['pa', upiId],
    ['pn', payeeName],
    ['am', String(amount)],
    ['cu', 'INR'],
    ['tn', note],
  ]
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  return `upi://pay?${query}`;
}
