// 2. UTILITÁRIOS DE DATA, ISBN E FORMATAÇÃO
// ============================================================================
export function toISODate(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function formatDateBR(isoDate) {
  if (!isoDate) return '—';
  const parts = isoDate.split('T')[0].split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getOverdueDays(dueDateStr, returnDateStr = null) {
  if (!dueDateStr) return 0;
  const ref = returnDateStr ? new Date(`${returnDateStr}T00:00:00`) : new Date();
  ref.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDateStr}T00:00:00`);
  due.setHours(0, 0, 0, 0);
  const diffMs = ref.getTime() - due.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

export function isDueToday(dueDateStr) {
  if (!dueDateStr) return false;
  return dueDateStr === toISODate(new Date());
}

export function formatISBN(raw) {
  const digits = raw.replace(/[^0-9Xx]/g, '').toUpperCase().slice(0, 13);
  if (digits.length <= 3) return digits;
  if (digits.length <= 10) {
    // Formato ISBN-10: X-XXXX-XXXX-X
    const p1 = digits.slice(0, 1);
    const p2 = digits.slice(1, 5);
    const p3 = digits.slice(5, 9);
    const p4 = digits.slice(9, 10);
    return [p1, p2, p3, p4].filter(Boolean).join('-');
  }
  // Formato ISBN-13: XXX-XX-XXXX-XXX-X
  const p1 = digits.slice(0, 3);
  const p2 = digits.slice(3, 5);
  const p3 = digits.slice(5, 9);
  const p4 = digits.slice(9, 12);
  const p5 = digits.slice(12, 13);
  return [p1, p2, p3, p4, p5].filter(Boolean).join('-');
}

export function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function matchesMultiTermSearch(query, fields) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;
  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  const haystack = fields.map((f) => normalizeText(f)).join(' ');
  return terms.every((term) => haystack.includes(term));
}

export function generateId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

